"use client";

import { ImagePlus, Star, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Field, FormError, Select } from "@/components/ui/form";
import { Card, SectionHeading } from "@/components/ui/layout";
import {
  deleteProfilePhotoAction,
  setPhotoPrivacyAction,
  setPrimaryPhotoAction,
  uploadProfilePhotoAction,
} from "@/lib/actions/photos";
import {
  MAX_PROFILE_PHOTOS,
  type PhotoActionState,
  type PhotoPrivacyValue,
} from "@/lib/photos/limits";

/**
 * Photo management for your own matrimony profile.
 *
 * The thumbnails come from `/api/photos/[photoId]` like everyone else's do —
 * the owner is simply cleared for the full resolution. Nothing here is a
 * privileged path into the bytes.
 */

const PRIVACY_LABELS: Record<PhotoPrivacyValue, string> = {
  PUBLIC: "Any member can see it",
  BLURRED: "Blurred until you match",
  MATCH_ONLY: "Only your matches",
};

export interface ManagedPhoto {
  id: string;
  privacy: PhotoPrivacyValue;
  isPrimary: boolean;
}

const initialState: PhotoActionState = {};

function UploadButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className={buttonClasses("primary", "sm")}
    >
      {pending ? "Uploading…" : "Upload photo"}
    </button>
  );
}

/**
 * The file input plus the filename it is showing. Owns that one piece of
 * state so the parent can drop and rebuild it with a `key` after an upload.
 */
function PhotoPicker({ disabled }: { disabled: boolean }) {
  const [fileName, setFileName] = useState<string | null>(null);

  return (
    <Field label="Add a photo" htmlFor="photo">
      <label
        htmlFor="photo"
        className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-line px-4 py-3 text-sm text-text-muted hover:border-brand"
      >
        <ImagePlus className="size-4 shrink-0" aria-hidden />
        <span className="truncate">
          {fileName ?? "JPEG, PNG or WebP, up to 5MB"}
        </span>
      </label>
      <input
        id="photo"
        name="photo"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        disabled={disabled}
        onChange={(event) =>
          setFileName(event.currentTarget.files?.[0]?.name ?? null)
        }
      />
    </Field>
  );
}

export function PhotoManager({
  photos,
  hasProfile,
}: {
  photos: ManagedPhoto[];
  hasProfile: boolean;
}) {
  const [state, formAction] = useActionState(
    uploadProfilePhotoAction,
    initialState,
  );

  const full = photos.length >= MAX_PROFILE_PHOTOS;

  return (
    <Card className="flex flex-col gap-5">
      <div>
        <SectionHeading title="Photos" />
        <p className="mt-1 text-sm text-text-muted">
          Up to {MAX_PROFILE_PHOTOS}. Every photo is stored blurred as well, and
          members you have not matched with are only ever sent the blurred
          version — never the original.
        </p>
      </div>

      {!hasProfile ? (
        <p className="rounded-xl border border-line bg-bg-subtle px-4 py-3 text-sm text-text-muted">
          Save your profile details below first — then you can add photos.
        </p>
      ) : null}

      {photos.length > 0 ? (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {photos.map((photo) => (
            <li
              key={photo.id}
              className="flex flex-col gap-2 rounded-xl border border-line p-2"
            >
              <div className="relative overflow-hidden rounded-lg bg-bg-subtle">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/photos/${photo.id}`}
                  alt=""
                  className="aspect-[4/5] w-full object-cover"
                />
                {photo.isPrimary ? (
                  <span className="absolute left-2 top-2">
                    <Badge tone="positive">
                      <Star className="size-3" aria-hidden />
                      Main
                    </Badge>
                  </span>
                ) : null}
              </div>

              <form action={setPhotoPrivacyAction}>
                <input type="hidden" name="photoId" value={photo.id} />
                <Select
                  name="privacy"
                  defaultValue={photo.privacy}
                  aria-label="Who can see this photo"
                  className="text-xs"
                  onChange={(event) => event.currentTarget.form?.requestSubmit()}
                >
                  {Object.entries(PRIVACY_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </form>

              {/* Stacked, not side by side: at three columns on a phone these
                  cards are too narrow for two buttons without wrapping. */}
              <div className="flex flex-col gap-2">
                {!photo.isPrimary ? (
                  <form action={setPrimaryPhotoAction}>
                    <input type="hidden" name="photoId" value={photo.id} />
                    <button
                      className={`${buttonClasses("secondary", "sm")} w-full whitespace-nowrap`}
                    >
                      Make main
                    </button>
                  </form>
                ) : null}

                <form action={deleteProfilePhotoAction}>
                  <input type="hidden" name="photoId" value={photo.id} />
                  <button
                    className={`${buttonClasses("secondary", "sm")} w-full whitespace-nowrap`}
                    aria-label="Remove this photo"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                    Remove
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <form
        action={formAction}
        className="flex flex-col gap-4 border-t border-line pt-5"
      >
        {state.error ? <FormError>{state.error}</FormError> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          {/* Remounts after each successful upload, which is what clears the
              chosen file — no effect, no cascading render. */}
          <PhotoPicker
            key={state.count ?? 0}
            disabled={!hasProfile || full}
          />

          <Field label="Who can see it" htmlFor="privacy">
            <Select id="privacy" name="privacy" defaultValue="BLURRED">
              {Object.entries(PRIVACY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="flex items-center gap-3">
          <UploadButton disabled={!hasProfile || full} />
          {full ? (
            <p className="text-xs text-text-muted">
              You have reached {MAX_PROFILE_PHOTOS} photos. Remove one to add
              another.
            </p>
          ) : null}
        </div>
      </form>
    </Card>
  );
}
