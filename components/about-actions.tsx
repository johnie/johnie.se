import { CopyIcon, FileImageIcon, FilePdfIcon } from "@phosphor-icons/react";

import { toast } from "@/components/ui/toast";
import { HEADSHOT_DOWNLOAD_URL, RESUME_URL } from "@/lib/constants";

const downloadHeadshot = () => {
  toast.add({ title: "Downloading headshot", type: "success" });
};

const copyBio = async (bio: string) => {
  if (!navigator.clipboard) {
    toast.add({ title: "Clipboard API not available", type: "error" });

    return;
  }

  try {
    await navigator.clipboard.writeText(bio);
    toast.add({ title: "Copied bio to clipboard", type: "success" });
  } catch (error) {
    console.error("Failed to copy bio to clipboard:", error);
    toast.add({ title: "Failed to copy bio to clipboard", type: "error" });
  }
};

const ACTION_CLASS_NAME =
  "flex items-center rounded-xl border-none px-4 py-2 text-sm text-neutral-500 transition-[background-color,scale] duration-150 hover:bg-neutral-50 active:scale-[0.97] active:bg-neutral-100 active:duration-0 md:text-base dark:text-neutral-400 dark:hover:bg-neutral-900 dark:active:bg-neutral-800";

export const AboutActions = ({
  longBio,
  shortBio,
}: {
  longBio: string;
  shortBio: string;
}) => (
  <div className="-ml-4 grid justify-items-start sm:grid-cols-[max-content_max-content] sm:gap-x-4">
    <button
      className={ACTION_CLASS_NAME}
      onClick={() => copyBio(shortBio)}
      type="button"
    >
      <CopyIcon className="mr-2 text-current" size={18} />
      Copy short bio
    </button>
    <button
      className={ACTION_CLASS_NAME}
      onClick={() => copyBio(longBio)}
      type="button"
    >
      <CopyIcon className="mr-2 text-current" size={18} />
      Copy long bio
    </button>
    <a
      className={`${ACTION_CLASS_NAME} no-underline`}
      download
      href={HEADSHOT_DOWNLOAD_URL}
      onClick={downloadHeadshot}
    >
      <FileImageIcon className="mr-2 text-current" size={18} />
      Download headshot
    </a>
    <a
      className={`${ACTION_CLASS_NAME} no-underline`}
      href={RESUME_URL}
      rel="noopener noreferrer"
      target="_blank"
    >
      <FilePdfIcon className="mr-2 text-current" size={18} />
      View résumé (PDF)
    </a>
  </div>
);
