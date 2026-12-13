import Swal from 'sweetalert2';

function isDarkMode(): boolean {
  return typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
}

function getThemeColors() {
  const dark = isDarkMode();
  return {
    background: dark ? '#0f172a' : '#ffffff',
    color: dark ? '#f1f5f9' : '#0f172a',
    confirmButtonColor: dark ? '#059669' : '#047857',
    cancelButtonColor: dark ? '#334155' : '#64748b',
  };
}

export function showSuccessToast(title: string, text?: string): void {
  const theme = getThemeColors();
  void Swal.fire({
    toast: true,
    position: 'top-end',
    icon: 'success',
    title,
    text,
    showConfirmButton: false,
    timer: 3200,
    timerProgressBar: true,
    background: theme.background,
    color: theme.color,
    customClass: {
      popup: 'agripulse-swal-toast',
    },
  });
}

export function showSuccessAlert(title: string, text?: string, confirmText = 'OK'): Promise<void> {
  const theme = getThemeColors();
  return Swal.fire({
    icon: 'success',
    title,
    text,
    confirmButtonText: confirmText,
    background: theme.background,
    color: theme.color,
    confirmButtonColor: theme.confirmButtonColor,
    customClass: {
      popup: 'agripulse-swal-popup',
    },
  }).then(() => undefined);
}

export function showErrorAlert(title: string, text?: string, confirmText = 'OK'): Promise<void> {
  const theme = getThemeColors();
  return Swal.fire({
    icon: 'error',
    title,
    text,
    confirmButtonText: confirmText,
    background: theme.background,
    color: theme.color,
    confirmButtonColor: '#be123c',
    customClass: {
      popup: 'agripulse-swal-popup',
    },
  }).then(() => undefined);
}

export function showInfoToast(title: string, text?: string): void {
  const theme = getThemeColors();
  void Swal.fire({
    toast: true,
    position: 'top-end',
    icon: 'info',
    title,
    text,
    showConfirmButton: false,
    timer: 3400,
    timerProgressBar: true,
    background: theme.background,
    color: theme.color,
    customClass: {
      popup: 'agripulse-swal-toast',
    },
  });
}

export async function showConfirmDialog(options: {
  title: string;
  text?: string;
  confirmText: string;
  cancelText: string;
  danger?: boolean;
}): Promise<boolean> {
  const theme = getThemeColors();
  const res = await Swal.fire({
    icon: options.danger ? 'warning' : 'question',
    title: options.title,
    text: options.text,
    showCancelButton: true,
    confirmButtonText: options.confirmText,
    cancelButtonText: options.cancelText,
    reverseButtons: true,
    background: theme.background,
    color: theme.color,
    confirmButtonColor: options.danger ? '#be123c' : theme.confirmButtonColor,
    cancelButtonColor: theme.cancelButtonColor,
    customClass: {
      popup: 'agripulse-swal-popup',
    },
  });
  return res.isConfirmed;
}
