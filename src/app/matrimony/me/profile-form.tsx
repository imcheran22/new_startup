"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { useFormStatus } from "react-dom";

import { buttonClasses } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Card } from "@/components/ui/layout";
import { saveProfileAction } from "@/lib/actions/matrimony";
import {
  DIET_LABELS,
  EDUCATION_LABELS,
  INCOME_LABELS,
  MARITAL_LABELS,
} from "@/lib/display";
import { cn } from "@/lib/utils";

interface ProfileInput {
  education: string | null;
  educationLevel: string | null;
  profession: string | null;
  employer: string | null;
  incomeBand: string | null;
  heightCm: number | null;
  maritalStatus: string | null;
  diet: string | null;
  aboutMe: string | null;
  fatherOccupation: string | null;
  motherOccupation: string | null;
  brothersCount: number | null;
  sistersCount: number | null;
  familyNote: string | null;
  prefAgeMin: number | null;
  prefAgeMax: number | null;
  prefNote: string | null;
  horoscope: {
    birthStar: string | null;
    rashi: string | null;
    gothram: string | null;
    birthTime: string | null;
    birthPlace: string | null;
  } | null;
}

const STEPS = [
  { id: "about", label: "About you" },
  { id: "career", label: "Education & work" },
  { id: "family", label: "Family" },
  { id: "preferences", label: "Preferences" },
  { id: "horoscope", label: "Horoscope" },
] as const;

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={buttonClasses("primary", "lg")}
    >
      {pending ? "Saving…" : "Save profile"}
    </button>
  );
}

/**
 * Multi-step form, single submission.
 *
 * Every step stays mounted and is hidden with CSS rather than unmounted, so
 * one submit carries the whole profile. Unmounting steps loses answers the
 * moment someone steps back to check something, which is exactly what people
 * do on a long form like this.
 */
export function ProfileForm({ profile }: { profile: ProfileInput | null }) {
  const [step, setStep] = useState(0);
  const value = (v: string | number | null | undefined): string =>
    v === null || v === undefined ? "" : String(v);

  return (
    <form action={saveProfileAction} className="flex flex-col gap-5">
      {/* ---- step rail ---- */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {STEPS.map((item, index) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setStep(index)}
            aria-current={index === step ? "step" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-medium transition-colors",
              index === step
                ? "border-brand bg-brand text-on-brand"
                : index < step
                  ? "border-line bg-surface text-text"
                  : "border-line bg-surface text-text-muted",
            )}
          >
            {index < step ? (
              <Check className="size-3.5" aria-hidden />
            ) : (
              <span className="text-xs opacity-60">{index + 1}</span>
            )}
            {item.label}
          </button>
        ))}
      </div>

      <Card className="flex flex-col gap-5">
        {/* ---- 1. about ---- */}
        <fieldset className={cn("flex flex-col gap-5", step !== 0 && "hidden")}>
          <legend className="sr-only">About you</legend>

          <Field
            label="A few lines about yourself"
            htmlFor="aboutMe"
            hint="What you do, what you enjoy, what matters to you. This is the part people actually read."
          >
            <Textarea
              id="aboutMe"
              name="aboutMe"
              rows={5}
              maxLength={2000}
              defaultValue={value(profile?.aboutMe)}
              placeholder="I work in Chennai, I am close to my family, and I spend my weekends…"
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Height (cm)" htmlFor="heightCm">
              <Input
                id="heightCm"
                name="heightCm"
                type="number"
                min={120}
                max={220}
                defaultValue={value(profile?.heightCm)}
              />
            </Field>

            <Field label="Marital status" htmlFor="maritalStatus">
              <Select
                id="maritalStatus"
                name="maritalStatus"
                defaultValue={value(profile?.maritalStatus)}
              >
                <option value="">Prefer not to say</option>
                {Object.entries(MARITAL_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Diet" htmlFor="diet">
              <Select id="diet" name="diet" defaultValue={value(profile?.diet)}>
                <option value="">Prefer not to say</option>
                {Object.entries(DIET_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </fieldset>

        {/* ---- 2. career ---- */}
        <fieldset className={cn("flex flex-col gap-5", step !== 1 && "hidden")}>
          <legend className="sr-only">Education and work</legend>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Highest qualification" htmlFor="educationLevel">
              <Select
                id="educationLevel"
                name="educationLevel"
                defaultValue={value(profile?.educationLevel)}
              >
                <option value="">Prefer not to say</option>
                {Object.entries(EDUCATION_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="Course and college"
              htmlFor="education"
              hint="For example: B.E. Computer Science, Anna University"
            >
              <Input
                id="education"
                name="education"
                defaultValue={value(profile?.education)}
              />
            </Field>

            <Field label="Profession" htmlFor="profession">
              <Input
                id="profession"
                name="profession"
                defaultValue={value(profile?.profession)}
                placeholder="Software engineer"
              />
            </Field>

            <Field label="Employer" htmlFor="employer">
              <Input
                id="employer"
                name="employer"
                defaultValue={value(profile?.employer)}
                placeholder="Company, or 'family business'"
              />
            </Field>
          </div>

          <Field
            label="Annual income"
            htmlFor="incomeBand"
            hint="Hidden from other members unless you choose to show it."
          >
            <Select
              id="incomeBand"
              name="incomeBand"
              defaultValue={value(profile?.incomeBand)}
            >
              <option value="">Prefer not to say</option>
              {Object.entries(INCOME_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
        </fieldset>

        {/* ---- 3. family ---- */}
        <fieldset className={cn("flex flex-col gap-5", step !== 2 && "hidden")}>
          <legend className="sr-only">Family</legend>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Father's occupation" htmlFor="fatherOccupation">
              <Input
                id="fatherOccupation"
                name="fatherOccupation"
                defaultValue={value(profile?.fatherOccupation)}
              />
            </Field>

            <Field label="Mother's occupation" htmlFor="motherOccupation">
              <Input
                id="motherOccupation"
                name="motherOccupation"
                defaultValue={value(profile?.motherOccupation)}
              />
            </Field>

            <Field label="Brothers" htmlFor="brothersCount">
              <Input
                id="brothersCount"
                name="brothersCount"
                type="number"
                min={0}
                max={15}
                defaultValue={value(profile?.brothersCount)}
              />
            </Field>

            <Field label="Sisters" htmlFor="sistersCount">
              <Input
                id="sistersCount"
                name="sistersCount"
                type="number"
                min={0}
                max={15}
                defaultValue={value(profile?.sistersCount)}
              />
            </Field>
          </div>

          <Field
            label="About your family"
            htmlFor="familyNote"
            hint="Where they are from, what they do, how traditional the household is."
          >
            <Textarea
              id="familyNote"
              name="familyNote"
              rows={4}
              maxLength={2000}
              defaultValue={value(profile?.familyNote)}
            />
          </Field>
        </fieldset>

        {/* ---- 4. preferences ---- */}
        <fieldset className={cn("flex flex-col gap-5", step !== 3 && "hidden")}>
          <legend className="sr-only">Partner preferences</legend>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Preferred age from" htmlFor="prefAgeMin">
              <Input
                id="prefAgeMin"
                name="prefAgeMin"
                type="number"
                min={18}
                max={80}
                defaultValue={value(profile?.prefAgeMin)}
              />
            </Field>

            <Field label="Preferred age to" htmlFor="prefAgeMax">
              <Input
                id="prefAgeMax"
                name="prefAgeMax"
                type="number"
                min={18}
                max={80}
                defaultValue={value(profile?.prefAgeMax)}
              />
            </Field>
          </div>

          <Field
            label="What you are looking for"
            htmlFor="prefNote"
            hint="Be honest and be kind. Other families read this."
          >
            <Textarea
              id="prefNote"
              name="prefNote"
              rows={4}
              maxLength={2000}
              defaultValue={value(profile?.prefNote)}
            />
          </Field>
        </fieldset>

        {/* ---- 5. horoscope ---- */}
        <fieldset className={cn("flex flex-col gap-5", step !== 4 && "hidden")}>
          <legend className="sr-only">Horoscope</legend>

          <p className="rounded-xl border border-line bg-bg-subtle px-4 py-3 text-sm text-text-muted">
            Entirely optional. These details are shown only to members you have
            matched with.
          </p>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Birth star (nakshatra)" htmlFor="birthStar">
              <Input
                id="birthStar"
                name="birthStar"
                defaultValue={value(profile?.horoscope?.birthStar)}
              />
            </Field>

            <Field label="Rashi" htmlFor="rashi">
              <Input
                id="rashi"
                name="rashi"
                defaultValue={value(profile?.horoscope?.rashi)}
              />
            </Field>

            <Field label="Gothram" htmlFor="gothram">
              <Input
                id="gothram"
                name="gothram"
                defaultValue={value(profile?.horoscope?.gothram)}
              />
            </Field>

            <Field label="Time of birth" htmlFor="birthTime" hint="24-hour, e.g. 04:35">
              <Input
                id="birthTime"
                name="birthTime"
                defaultValue={value(profile?.horoscope?.birthTime)}
                placeholder="04:35"
              />
            </Field>

            <Field label="Place of birth" htmlFor="birthPlace">
              <Input
                id="birthPlace"
                name="birthPlace"
                defaultValue={value(profile?.horoscope?.birthPlace)}
              />
            </Field>
          </div>
        </fieldset>
      </Card>

      {/* ---- navigation ---- */}
      <div className="flex flex-wrap items-center gap-3">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className={buttonClasses("secondary", "lg")}
          >
            Back
          </button>
        ) : null}

        {step < STEPS.length - 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            className={buttonClasses("primary", "lg")}
          >
            Continue
          </button>
        ) : null}

        <div className="ml-auto">
          <SaveButton />
        </div>
      </div>

      <p className="text-xs text-text-muted">
        You can save at any point — you do not have to finish every step now.
      </p>
    </form>
  );
}
