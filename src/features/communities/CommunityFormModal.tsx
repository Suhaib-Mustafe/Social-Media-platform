import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Globe2, Lock, Users } from "lucide-react";
import type { Community } from "@/types/models";
import type { CommunityVisibility } from "@/types/database";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { communitySchema, type CommunityValues } from "@/lib/validation";
import { createCommunity, updateCommunity } from "@/services/communities.service";
import { normalizeError } from "@/lib/errors";
import { slugify } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { ImagePicker } from "@/components/shared/ImagePicker";

interface CommunityFormModalProps {
  open: boolean;
  onClose: () => void;
  community?: Community | null;
  onSaved?: (community: Community) => void;
}

export function CommunityFormModal({ open, onClose, community, onSaved }: CommunityFormModalProps) {
  const { profile } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const [avatar, setAvatar] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [slugTouched, setSlugTouched] = useState(Boolean(community));
  const [formError, setFormError] = useState<string | null>(null);

  const defaults = useMemo<CommunityValues>(
    () => ({
      name: community?.name ?? "",
      slug: community?.slug ?? "",
      description: community?.description ?? "",
      visibility: community?.visibility ?? "public",
    }),
    [community],
  );

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CommunityValues>({
    resolver: zodResolver(communitySchema),
    defaultValues: defaults,
  });

  const name = useWatch({ control, name: "name" });
  const visibility = watch("visibility");

  useEffect(() => {
    if (!open) return;
    reset(defaults);
    setAvatar(null);
    setCover(null);
    setFormError(null);
    setSlugTouched(Boolean(community));
  }, [open, defaults, reset, community]);

  useEffect(() => {
    if (!open || slugTouched) return;
    setValue("slug", slugify(name ?? ""), { shouldValidate: false });
  }, [name, open, setValue, slugTouched]);

  async function onSubmit(values: CommunityValues) {
    if (!profile) return;
    setFormError(null);
    try {
      const saved = community
        ? await updateCommunity({
            communityId: community.id,
            meId: profile.id,
            name: values.name,
            slug: values.slug,
            description: values.description ?? "",
            visibility: values.visibility,
            avatar,
            cover,
          })
        : await createCommunity({
            ownerId: profile.id,
            name: values.name,
            slug: values.slug,
            description: values.description ?? "",
            visibility: values.visibility,
            avatar,
            cover,
          });

      toast({
        title: community ? t("community.updated") : t("community.created"),
        variant: "success",
      });
      onSaved?.(saved);
      onClose();
    } catch (error) {
      const normalized = normalizeError(error);
      setFormError(
        normalized.code === "duplicate"
          ? t("community.slugTaken")
          : t(`error.${normalized.code}` as Parameters<typeof t>[0]),
      );
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={community ? t("community.editTitle") : t("community.createTitle")}
      description={community ? undefined : t("community.createSubtitle")}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {formError && (
          <div role="alert" className="rounded-xl bg-danger-soft px-3.5 py-3 text-xs font-semibold text-danger">
            {formError}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
          <div>
            <Input
              label={t("community.name")}
              placeholder={t("community.namePlaceholder")}
              error={errors.name ? t(errors.name.message as Parameters<typeof t>[0]) : undefined}
              {...register("name")}
            />
          </div>
          <ImagePicker
            file={avatar}
            onChange={setAvatar}
            currentUrl={community?.avatar_url}
            label={t("profile.avatar")}
          />
        </div>

        <Input
          label={t("community.slug")}
          hint={t("community.slugHint")}
          leadingIcon={<span className="text-sm font-bold text-subtle">/c/</span>}
          error={errors.slug ? t(errors.slug.message as Parameters<typeof t>[0]) : undefined}
          {...register("slug", {
            onChange: (event: ChangeEvent<HTMLInputElement>) => {
              setSlugTouched(true);
              setValue("slug", slugify(event.target.value), { shouldValidate: false });
            },
          })}
        />

        <Textarea
          label={t("community.description")}
          placeholder={t("community.descriptionPlaceholder")}
          rows={4}
          error={
            errors.description
              ? t(errors.description.message as Parameters<typeof t>[0])
              : undefined
          }
          {...register("description")}
        />

        <ImagePicker
          file={cover}
          onChange={setCover}
          currentUrl={community?.cover_url}
          label={t("profile.cover")}
          aspect="cover"
        />

        <fieldset>
          <legend className="label">{t("community.visibility")}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                {
                  value: "public" as CommunityVisibility,
                  icon: Globe2,
                  label: t("community.public"),
                  hint: t("community.publicHint"),
                },
                {
                  value: "private" as CommunityVisibility,
                  icon: Lock,
                  label: t("community.private"),
                  hint: t("community.privateHint"),
                },
              ] as const
            ).map((option) => {
              const Icon = option.icon;
              const active = visibility === option.value;
              return (
                <label
                  key={option.value}
                  className={cn(
                    "flex cursor-pointer gap-3 rounded-xl border px-3.5 py-3 transition",
                    active
                      ? "border-brand-800 bg-sage-soft/60 ring-1 ring-brand-800"
                      : "border-line bg-paper hover:border-line-strong",
                  )}
                >
                  <input
                    type="radio"
                    value={option.value}
                    className="sr-only"
                    {...register("visibility")}
                  />
                  <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", active ? "text-brand-800" : "text-muted")} />
                  <span>
                    <span className="block text-sm font-extrabold text-brand-950">{option.label}</span>
                    <span className="mt-0.5 block text-[0.6875rem] leading-relaxed text-muted">
                      {option.hint}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            loading={isSubmitting}
            icon={<Users className="h-4 w-4" />}
          >
            {community ? t("common.save") : t("community.createButton")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
