import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiFetch } from '@/lib/api';
import { resolveApiUrl } from '@/lib/api-url';
import type { SurveyBranding, SurveyBrandingAsset } from '@/types/survey';
import { mergeSurveyBranding, normalizeBrandingAsset } from '../lib/survey-appearance';

interface SurveyBrandingCardProps {
  branding?: SurveyBranding;
  onBrandingChange: (branding: SurveyBranding) => void;
}

const ACCEPTED_TYPES = 'image/png,image/jpeg,image/jpg,image/webp,image/svg+xml,.svg,.png,.jpg,.jpeg,.webp';

export const SurveyBrandingCard: React.FC<SurveyBrandingCardProps> = ({
  branding,
  onBrandingChange,
}) => {
  const mergedBranding = mergeSurveyBranding(branding);
  const [uploading, setUploading] = useState<'logo' | 'coverImage' | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const scrollAnchorRef = useRef<HTMLDivElement>(null);

  const updateAsset = (
    field: 'logo' | 'coverImage',
    updates: Partial<SurveyBrandingAsset> | null,
  ) => {
    onBrandingChange({
      ...mergedBranding,
      [field]: updates
        ? {
            ...(normalizeBrandingAsset(mergedBranding[field]) ?? { url: '' }),
            ...updates,
          }
        : undefined,
    });
  };

  const preserveScroll = () => {
    const scroller = scrollAnchorRef.current?.closest('[data-editor-scroll]') as HTMLElement | null;
    return scroller?.scrollTop ?? window.scrollY;
  };

  const restoreScroll = (top: number) => {
    requestAnimationFrame(() => {
      const scroller = scrollAnchorRef.current?.closest('[data-editor-scroll]') as HTMLElement | null;
      if (scroller) {
        scroller.scrollTop = top;
      } else {
        window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
      }
    });
  };

  const handleUpload = async (
    field: 'logo' | 'coverImage',
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const scrollTop = preserveScroll();
    setUploadError(null);
    setUploadSuccess(null);
    setUploading(field);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const result = await apiFetch('/upload/branding', {
        method: 'POST',
        body: formData,
      }) as { url: string };

      updateAsset(field, { url: result.url });
      setUploadSuccess(field === 'logo' ? 'Logo uploaded.' : 'Cover image uploaded.');
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Upload failed');
    } finally {
      setUploading(null);
      restoreScroll(scrollTop);
    }
  };

  const logo = normalizeBrandingAsset(mergedBranding.logo);
  const cover = normalizeBrandingAsset(mergedBranding.coverImage);

  return (
    <section className="rounded-[34px] border border-border/70 bg-background shadow-[0_14px_50px_rgba(15,15,15,0.05)]">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-t-[34px] border-b border-border/60 bg-muted/[0.18] px-6 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border/70 bg-background">
            <ImagePlus className="h-4 w-4 text-foreground/70" />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">
              Branding
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Upload from your device or paste a URL for logo and cover image.
            </p>
          </div>
        </div>
      </div>

      <div ref={scrollAnchorRef} className="grid gap-0 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)] lg:divide-x lg:divide-border/60">
        <div className="space-y-8 px-6 py-8 sm:px-8">
          {uploadError ? (
            <p className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {uploadError}
            </p>
          ) : null}
          {uploadSuccess ? (
            <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-sm text-emerald-700">
              {uploadSuccess}
            </p>
          ) : null}
          {uploading ? (
            <p className="rounded-xl border border-border/70 bg-muted/[0.08] px-3 py-2 text-sm text-muted-foreground">
              Uploading {uploading === 'logo' ? 'logo' : 'cover image'}…
            </p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="survey-logo-url" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Logo URL
              </Label>
              <div className="flex flex-wrap gap-2">
                <Input
                  id="survey-logo-url"
                  value={logo?.url ?? ''}
                  onChange={(e) => updateAsset('logo', { url: e.target.value })}
                  placeholder="https://example.com/logo.png"
                  className="min-w-[200px] flex-1 rounded-xl border-border/70 bg-muted/[0.08]"
                />
                <input
                  ref={logoInputRef}
                  aria-label="Upload logo image"
                  type="file"
                  accept={ACCEPTED_TYPES}
                  className="sr-only"
                  tabIndex={-1}
                  onChange={(event) => {
                    void handleUpload('logo', event);
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl"
                  disabled={uploading !== null}
                  onClick={() => logoInputRef.current?.click()}
                >
                  {uploading === 'logo' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                  Upload
                </Button>
                {logo?.url ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="rounded-xl text-muted-foreground"
                    onClick={() => updateAsset('logo', null)}
                    aria-label="Remove logo"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="survey-logo-alt" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Logo Alt
              </Label>
              <Input
                id="survey-logo-alt"
                value={logo?.alt ?? ''}
                onChange={(e) => updateAsset('logo', { alt: e.target.value })}
                placeholder="Brand logo"
                className="rounded-xl border-border/70 bg-muted/[0.08]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="survey-logo-width" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Logo Width
              </Label>
              <Input
                id="survey-logo-width"
                type="number"
                value={logo?.width ?? 140}
                onChange={(e) => updateAsset('logo', { width: Number(e.target.value) || 140 })}
                className="rounded-xl border-border/70 bg-muted/[0.08]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="survey-cover-url" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Cover Image URL
              </Label>
              <div className="flex flex-wrap gap-2">
                <Input
                  id="survey-cover-url"
                  value={cover?.url ?? ''}
                  onChange={(e) => updateAsset('coverImage', { url: e.target.value })}
                  placeholder="https://example.com/cover.png"
                  className="min-w-[200px] flex-1 rounded-xl border-border/70 bg-muted/[0.08]"
                />
                <input
                  ref={coverInputRef}
                  aria-label="Upload cover image"
                  type="file"
                  accept={ACCEPTED_TYPES}
                  className="sr-only"
                  tabIndex={-1}
                  onChange={(event) => {
                    void handleUpload('coverImage', event);
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl"
                  disabled={uploading !== null}
                  onClick={() => coverInputRef.current?.click()}
                >
                  {uploading === 'coverImage' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                  Upload
                </Button>
                {cover?.url ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="rounded-xl text-muted-foreground"
                    onClick={() => updateAsset('coverImage', null)}
                    aria-label="Remove cover image"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="survey-cover-alt" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Cover Alt
              </Label>
              <Input
                id="survey-cover-alt"
                value={cover?.alt ?? ''}
                onChange={(e) => updateAsset('coverImage', { alt: e.target.value })}
                placeholder="Cover image"
                className="rounded-xl border-border/70 bg-muted/[0.08]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="survey-cover-height" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Cover Height
              </Label>
              <select
                id="survey-cover-height"
                value={cover?.height ?? 'md'}
                onChange={(e) => updateAsset('coverImage', { height: e.target.value as 'sm' | 'md' | 'lg' })}
                className="osb-select flex h-11 w-full rounded-xl border border-border/70 bg-muted/[0.08] px-3 pr-10 text-sm outline-none focus:border-foreground/25"
              >
                <option value="sm">Small</option>
                <option value="md">Medium</option>
                <option value="lg">Large</option>
              </select>
            </div>
          </div>
        </div>

        <div className="rounded-b-[34px] bg-muted/[0.05] px-6 py-8 sm:px-8 lg:rounded-none lg:rounded-br-[34px]">
          <div className="lg:sticky lg:top-6 lg:self-start">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Preview
            </p>

            <div className="mt-4 overflow-hidden rounded-[28px] border border-border/70 bg-background shadow-[0_18px_40px_rgba(15,15,15,0.08)]">
              {(() => {
                const coverHeightClass = cover?.height === 'sm'
                  ? 'h-32'
                  : cover?.height === 'lg'
                    ? 'h-56'
                    : 'h-44';
                return cover?.url ? (
                  <img
                    src={resolveApiUrl(cover.url)}
                    alt={cover.alt || 'Cover image'}
                    className={`${coverHeightClass} w-full object-cover transition-all`}
                  />
                ) : (
                  <div className={`flex ${coverHeightClass} items-center justify-center bg-muted/[0.18] text-sm text-muted-foreground transition-all`}>
                    Cover image preview · {cover?.height === 'sm' ? 'Small' : cover?.height === 'lg' ? 'Large' : 'Medium'}
                  </div>
                );
              })()}

              <div className="flex items-center gap-4 px-5 py-5">
                {logo?.url ? (
                  <img
                    src={resolveApiUrl(logo.url)}
                    alt={logo.alt || 'Logo'}
                    className="max-h-12 w-auto rounded-md object-contain"
                    style={{ width: logo.width ? `${logo.width}px` : undefined }}
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-dashed border-border/70 text-xs text-muted-foreground">
                    Logo
                  </div>
                )}

                <div>
                  <p className="text-sm font-medium text-foreground">Public shell branding</p>
                  <p className="text-xs text-muted-foreground">Logo in the header, cover image above the form canvas.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
