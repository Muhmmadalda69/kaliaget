import Swal from "sweetalert2";

type ConfirmOptions = {
  title: string;
  text: string;
  confirmText?: string;
};

export async function confirmDanger({
  title,
  text,
  confirmText = "Ya, hapus",
}: ConfirmOptions) {
  const result = await Swal.fire({
    title,
    text,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: "Batal",
    confirmButtonColor: "#b91c1c",
    cancelButtonColor: "#64748b",
    reverseButtons: true,
    focusCancel: true,
  });

  return result.isConfirmed;
}
