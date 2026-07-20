"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Inbox,
  Loader2,
  Mail,
  MailOpen,
  RefreshCw,
  Reply,
  Trash2,
} from "lucide-react";
import {
  AdminMobileNavigation,
  AdminSidebar,
} from "@/components/admin/AdminNavigation";
import { confirmDanger } from "@/lib/sweet-alert";

type ContactMessage = {
  _id: string;
  name: string;
  email: string;
  message: string;
  read: boolean;
  createdAt?: string;
};

async function readJson(response: Response) {
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.error || "Terjadi kesalahan.");
  return json;
}

function formatSentAt(value?: string) {
  if (!value) return "Waktu tidak tersedia";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function MessageSkeleton() {
  return (
    <div className="grid gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className={`rounded-organic border bg-white p-5 shadow-glass ${
            i === 0 ? "border-accent/40 ring-2 ring-accent/10" : "border-primary/10"
          }`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            {/* Left: content */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <div className="h-6 w-32 animate-pulse rounded-lg bg-ink/8" />
                {i === 0 && (
                  <div className="h-5 w-12 animate-pulse rounded-full bg-accent/20" />
                )}
              </div>
              <div className="mt-2 h-4 w-48 animate-pulse rounded-full bg-primary/10" />
              <div className="mt-1 h-3 w-28 animate-pulse rounded-full bg-ink/5" />
              {/* Message body */}
              <div className="mt-4 rounded-xl bg-cream p-4">
                <div className="h-3 w-full animate-pulse rounded-full bg-ink/8" />
                <div className="mt-2 h-3 w-5/6 animate-pulse rounded-full bg-ink/6" />
                <div className="mt-2 h-3 w-4/6 animate-pulse rounded-full bg-ink/5" />
                {i % 2 === 0 && (
                  <div className="mt-2 h-3 w-3/6 animate-pulse rounded-full bg-ink/4" />
                )}
              </div>
            </div>
            {/* Right: action buttons */}
            <div className="flex shrink-0 flex-wrap gap-2">
              <div className="h-8 w-28 animate-pulse rounded-full bg-primary/15" />
              <div className="h-8 w-28 animate-pulse rounded-full bg-ink/8" />
              <div className="h-8 w-8 animate-pulse rounded-full bg-red-50" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function MessageManager() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState("");
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    try {
      const json = await fetch("/api/admin/messages", { cache: "no-store" }).then(readJson);
      setMessages(json.messages ?? []);
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal memuat pesan.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  async function setRead(message: ContactMessage, read: boolean) {
    setWorkingId(message._id);
    try {
      await fetch(`/api/admin/messages/${message._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ read }),
      }).then(readJson);
      setMessages((current) =>
        current.map((item) => (item._id === message._id ? { ...item, read } : item))
      );
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal mengubah status pesan.",
      });
    } finally {
      setWorkingId("");
    }
  }

  async function deleteMessage(message: ContactMessage) {
    const confirmed = await confirmDanger({
      title: "Hapus pesan?",
      text: `Pesan dari ${message.name} akan dihapus permanen.`,
    });
    if (!confirmed) return;
    setWorkingId(message._id);
    try {
      await fetch(`/api/admin/messages/${message._id}`, { method: "DELETE" }).then(readJson);
      setMessages((current) => current.filter((item) => item._id !== message._id));
      setNotice({ tone: "success", text: "Pesan dihapus." });
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal menghapus pesan.",
      });
    } finally {
      setWorkingId("");
    }
  }

  const unreadCount = messages.filter((message) => !message.read).length;

  return (
    <div className="min-h-screen bg-cream">
      <AdminSidebar current="messages" />
      <div className="min-h-screen transition-[margin] duration-300 lg:ml-[280px] peer-data-[collapsed=true]/sidebar:lg:ml-[88px]">
        <AdminMobileNavigation current="messages" />
        <main className="mx-auto max-w-[1500px] px-4 py-6 pb-32 lg:pb-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Inbox className="h-6 w-6 text-primary" />
              <h1 className="font-heading text-2xl font-semibold text-primary-dark">Inbox Contact</h1>
            </div>
            <p className="mt-1 text-sm text-ink/60">
              {unreadCount} belum dibaca · {messages.length} pesan total
            </p>
          </div>
          <button
            type="button"
            onClick={loadMessages}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white px-4 py-2 text-sm font-semibold text-primary-dark hover:bg-primary/5 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Muat ulang
          </button>
        </div>

        {loading ? (
          <MessageSkeleton />
        ) : messages.length === 0 ? (
          <div className="rounded-organic border border-primary/10 bg-white px-6 py-16 text-center shadow-glass">
            <Mail className="mx-auto h-10 w-10 text-primary/35" />
            <p className="mt-3 font-semibold text-primary-dark">Belum ada pesan masuk.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {messages.map((message) => (
              <article
                key={message._id}
                className={`rounded-organic border bg-white p-5 shadow-glass ${
                  message.read ? "border-primary/10" : "border-accent/40 ring-2 ring-accent/10"
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-xl font-semibold text-primary-dark">
                        {message.name}
                      </h2>
                      {!message.read && (
                        <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
                          Baru
                        </span>
                      )}
                    </div>
                    <a
                      href={`mailto:${message.email}`}
                      className="mt-1 inline-block break-all text-sm font-medium text-primary hover:underline"
                    >
                      {message.email}
                    </a>
                    <p className="mt-1 text-xs text-ink/45">{formatSentAt(message.createdAt)}</p>
                    <p className="mt-4 whitespace-pre-wrap break-words rounded-xl bg-cream p-4 text-sm leading-6 text-ink/80">
                      {message.message}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <a
                      href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                        message.email
                      )}&su=${encodeURIComponent("Balasan dari Kaliaget")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => !message.read && setRead(message, true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-primary-dark"
                    >
                      <Reply className="h-4 w-4" /> Balas via Gmail
                    </a>
                    <button
                      type="button"
                      disabled={workingId === message._id}
                      onClick={() => setRead(message, !message.read)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 px-3 py-2 text-xs font-semibold text-primary-dark hover:bg-primary/5 disabled:opacity-50"
                    >
                      {message.read ? <Mail className="h-4 w-4" /> : <MailOpen className="h-4 w-4" />}
                      {message.read ? "Belum dibaca" : "Sudah dibaca"}
                    </button>
                    <button
                      type="button"
                      disabled={workingId === message._id}
                      onClick={() => deleteMessage(message)}
                      aria-label={`Hapus pesan dari ${message.name}`}
                      className="rounded-full border border-red-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        </main>
      </div>

      {notice && (
        <div
          role="status"
          className={`fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full px-5 py-3 text-sm font-medium text-white shadow-natural ${
            notice.tone === "error" ? "bg-red-600" : "bg-primary"
          }`}
        >
          {notice.tone === "error" ? (
            <AlertCircle className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          {notice.text}
        </div>
      )}
    </div>
  );
}
