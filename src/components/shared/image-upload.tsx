"use client";

import React, { useRef, useState } from "react";
import { Upload, X, Loader2, ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ImageUploadProps {
  value?: string;
  onChange: (url: string) => void;
  label?: string;
  hint?: string;
  aspectClass?: string;
}

export function ImageUpload({
  value,
  onChange,
  label = "Upload Image",
  hint = "PNG, JPG, WebP up to 5MB",
  aspectClass = "h-32 w-full",
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Upload failed");
      }
      onChange(data.url);
      toast.success("Image uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload image");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
        className="hidden"
        onChange={handleFileChange}
      />

      {value ? (
        <div
          className={cn(
            "relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100",
            aspectClass
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt={label}
            className="h-full w-full object-cover"
          />
          <div className="absolute right-2 top-2 flex gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="bg-white/90 backdrop-blur"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              Replace
            </Button>
            <Button
              type="button"
              size="icon"
              variant="destructive"
              onClick={() => onChange("")}
              aria-label="Remove image"
              className="h-8 w-8"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className={cn(
            "flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 text-center transition hover:border-indigo-400 hover:bg-indigo-50/40 cursor-pointer",
            aspectClass
          )}
        >
          {uploading ? (
            <>
              <Loader2 className="mb-1.5 h-6 w-6 animate-spin text-indigo-600" />
              <span className="text-xs font-medium text-slate-600">
                Uploading...
              </span>
            </>
          ) : (
            <>
              <ImageIcon className="mb-1.5 h-6 w-6 text-slate-400" />
              <span className="text-sm font-medium text-slate-700">{label}</span>
              <span className="mt-0.5 text-xs text-slate-500">{hint}</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
