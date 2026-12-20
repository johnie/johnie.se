import { Toast } from "@base-ui/react/toast";
import {
  CheckCircleIcon,
  InfoIcon,
  SpinnerGapIcon,
  WarningCircleIcon,
  XCircleIcon,
  XIcon,
} from "@phosphor-icons/react";

export const toast = Toast.createToastManager();

const STATUS_ICONS = {
  error: { className: "text-error", Icon: XCircleIcon },
  info: { className: "text-info", Icon: InfoIcon },
  loading: {
    className: "text-muted-foreground animate-spin motion-reduce:animate-none",
    Icon: SpinnerGapIcon,
  },
  success: { className: "text-success", Icon: CheckCircleIcon },
  warning: { className: "text-warning", Icon: WarningCircleIcon },
} as const;

const isStatus = (
  type: string | undefined
): type is keyof typeof STATUS_ICONS =>
  type !== undefined && Object.hasOwn(STATUS_ICONS, type);

const ToastStatusIcon = ({ type }: { type?: string }) => {
  if (!isStatus(type)) {
    return null;
  }

  const { className, Icon } = STATUS_ICONS[type];

  return (
    <Icon
      aria-hidden="true"
      className={`mt-0.5 size-5 shrink-0 ${className}`}
    />
  );
};

const ToastList = () => {
  const { toasts } = Toast.useToastManager();

  return (
    <Toast.Portal>
      <Toast.Viewport
        aria-label="Notifications"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex max-h-dvh flex-col gap-2 overflow-y-auto p-4 sm:inset-x-auto sm:right-0 sm:w-96"
      >
        {toasts.map((toastItem) => (
          <Toast.Root
            className="bg-background text-strong pointer-events-auto relative flex w-full items-start gap-3 rounded-xl border p-4 shadow-lg transition-[opacity,translate] duration-200 data-[ending-style]:translate-y-2 data-[ending-style]:opacity-0 data-[starting-style]:translate-y-2 data-[starting-style]:opacity-0 data-[swiping]:translate-x-[var(--toast-swipe-movement-x)] data-[swiping]:translate-y-[var(--toast-swipe-movement-y)] data-[swiping]:transition-none motion-reduce:transition-none"
            key={toastItem.id}
            toast={toastItem}
          >
            <ToastStatusIcon type={toastItem.type} />
            <Toast.Content className="flex min-w-0 flex-1 flex-col gap-1">
              {toastItem.title !== undefined && toastItem.title !== null && (
                <Toast.Title className="text-strong text-sm font-medium" />
              )}
              {toastItem.description !== undefined &&
                toastItem.description !== null && (
                  <Toast.Description className="text-muted-foreground text-sm" />
                )}
            </Toast.Content>
            {toastItem.actionProps && (
              <Toast.Action className="text-strong hover:bg-muted focus-visible:ring-faint inline-flex shrink-0 items-center justify-center rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none" />
            )}
            <Toast.Close
              aria-label="Dismiss notification"
              className="text-muted-foreground hover:bg-muted hover:text-strong focus-visible:ring-faint inline-flex size-6 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <XIcon aria-hidden="true" size={16} />
            </Toast.Close>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  );
};

export const Toaster = () => (
  <Toast.Provider limit={4} timeout={5000} toastManager={toast}>
    <ToastList />
  </Toast.Provider>
);
