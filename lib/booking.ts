import mongoose from "mongoose";
import { BookingModel } from "@/lib/models/Booking";
import { BookingSettingModel } from "@/lib/models/BookingSetting";
import { VenueClosureModel } from "@/lib/models/VenueClosure";
import { VenueModel } from "@/lib/models/Venue";
import {
  WHOLE_HOUR_RE,
  formatHourRange,
  isValidHourRange,
  timeToMinutes,
} from "@/lib/time";

type VenueLean = {
  _id: unknown;
  name: string;
  active: boolean;
  description?: string;
  location?: string;
  capacity?: number | null;
  sortOrder?: number;
};

type ClosureLean = {
  _id: unknown;
  venue?: unknown | null;
  date: string;
  startTime: string;
  endTime: string;
  reason: string;
};

type BookingLean = {
  _id: unknown;
  venue: unknown;
  date: string;
  startTime: string;
  endTime: string;
};

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = WHOLE_HOUR_RE;
export const toMinutes = timeToMinutes;

export function isValidTimeRange(startTime: string, endTime: string) {
  return isValidHourRange(startTime, endTime);
}

export function rangesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
) {
  return toMinutes(startA) < toMinutes(endB) && toMinutes(endA) > toMinutes(startB);
}

export function cleanWhatsapp(value: string) {
  return value.replace(/[^\d]/g, "").replace(/^0/, "62");
}

export function makeWhatsappUrl(phone: string, text: string) {
  const cleaned = cleanWhatsapp(phone);
  if (!cleaned) return "";
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(text)}`;
}

export function serializeDoc<T extends { _id: unknown }>(doc: T) {
  return {
    ...doc,
    _id: String(doc._id),
  };
}

export async function getBookingSettings() {
  const doc = await BookingSettingModel.findOne({ key: "main" })
    .lean<{ whatsapp?: string; confirmationMessage?: string } | null>()
    .exec();

  return {
    whatsapp: doc?.whatsapp ?? "",
    confirmationMessage:
      doc?.confirmationMessage ??
      "Halo, saya ingin konfirmasi booking tempat di Kaliaget.",
  };
}

export async function getVenueAvailability({
  date,
  startTime,
  endTime,
}: {
  date: string;
  startTime: string;
  endTime: string;
}) {
  const [venues, closures, bookings] = await Promise.all([
    VenueModel.find({ active: true })
      .sort({ sortOrder: 1, name: 1 })
      .lean<VenueLean[]>()
      .exec(),
    VenueClosureModel.find({ date }).lean<ClosureLean[]>().exec(),
    BookingModel.find({ date, status: "approved" }).lean<BookingLean[]>().exec(),
  ]);

  return venues.map((venue) => {
    const id = String(venue._id);
    const closed = closures.find((closure) => {
      const closureVenue = closure.venue ? String(closure.venue) : null;
      return (
        (!closureVenue || closureVenue === id) &&
        rangesOverlap(startTime, endTime, closure.startTime, closure.endTime)
      );
    });

    if (closed) {
      return {
        ...serializeDoc(venue),
        available: false,
        unavailableReason: `Ditutup: ${closed.reason}`,
      };
    }

    const booked = bookings.find(
      (booking) =>
        String(booking.venue) === id &&
        rangesOverlap(startTime, endTime, booking.startTime, booking.endTime)
    );

    if (booked) {
      return {
        ...serializeDoc(venue),
        available: false,
        unavailableReason: `Sudah dibooking pukul ${formatHourRange(booked.startTime, booked.endTime)}.`,
      };
    }

    return {
      ...serializeDoc(venue),
      available: true,
      unavailableReason: "",
    };
  });
}

export async function getUnavailableReason({
  venueId,
  date,
  startTime,
  endTime,
  excludeBookingId,
}: {
  venueId: string;
  date: string;
  startTime: string;
  endTime: string;
  excludeBookingId?: string;
}) {
  if (!mongoose.Types.ObjectId.isValid(venueId)) {
    return "Tempat tidak ditemukan.";
  }

  const venue = await VenueModel.findById(venueId)
    .lean<VenueLean | null>()
    .exec();
  if (!venue || !venue.active) {
    return "Tempat sedang tidak disewakan.";
  }

  const closures = await VenueClosureModel.find({
    date,
    $or: [{ venue: venue._id }, { venue: null }],
  })
    .lean<ClosureLean[]>()
    .exec();

  const closed = closures.find((closure) =>
    rangesOverlap(startTime, endTime, closure.startTime, closure.endTime)
  );
  if (closed) return `Ditutup: ${closed.reason}`;

  const query: Record<string, unknown> = {
    venue: venue._id,
    date,
    status: "approved",
  };
  if (excludeBookingId && mongoose.Types.ObjectId.isValid(excludeBookingId)) {
    query._id = { $ne: new mongoose.Types.ObjectId(excludeBookingId) };
  }

  const bookings = await BookingModel.find(query).lean<BookingLean[]>().exec();
  const booked = bookings.find((booking) =>
    rangesOverlap(startTime, endTime, booking.startTime, booking.endTime)
  );
  if (booked) {
    return `Sudah dibooking pukul ${formatHourRange(booked.startTime, booked.endTime)}.`;
  }

  return "";
}
