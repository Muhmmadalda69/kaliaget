export function cleanWhatsapp(value: string) {
  return value.replace(/[^\d]/g, "").replace(/^0/, "62");
}

export function makeWhatsappUrl(phone: string, text: string) {
  const cleaned = cleanWhatsapp(phone);
  if (!cleaned) return "";
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(text)}`;
}
