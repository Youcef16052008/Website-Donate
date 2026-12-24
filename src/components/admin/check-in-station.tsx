"use client";

import { Camera, CameraOff, CircleAlert, CircleCheck, History, ScanLine } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { checkIn, type CheckInResult } from "@/actions/missions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import { MEMBER_CODE_PATTERN } from "@/lib/options";
import type { MissionOption } from "./log-call-dialog";
import { useAdminText } from "./use-admin-text";

type CameraState = "off" | "starting" | "on" | "denied" | "unavailable";

/** Longest side of the picture given to the QR reader. Enough detail, and quick on older phones. */
const SCAN_SIZE = 640;

export function CheckInStation({ missions, missionId }: { missions: MissionOption[]; missionId: string }) {
  const text = useAdminText();
  const t = text.checkIn;
  const router = useRouter();
  const [result, setResult] = useState<(CheckInResult & { id: number }) | null>(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);

  const send = useCallback(
    async (code: string) => {
      if (sending.current) return;
      sending.current = true;
      setBusy(true);
      let next: CheckInResult;
      try {
        next = await checkIn(missionId, code);
      } catch {
        next = { tone: "problem", message: text.common.networkError };
      }
      navigator.vibrate?.(next.tone === "success" ? 80 : [60, 60, 60]);
      setResult((previous) => ({ ...next, id: (previous?.id ?? 0) + 1 }));
      setBusy(false);
      sending.current = false;
    },
    [missionId, text.common.networkError],
  );

  return (
    <div className="space-y-5">
      <Field id="check-in-mission" label={t.mission}>
        <Select
          id="check-in-mission"
          value={missionId}
          onChange={(event) => {
            setResult(null);
            router.replace(`/admin/check-in?mission=${event.target.value}`);
          }}
        >
          {missions.map((mission) => (
            <option key={mission.id} value={mission.id}>
              {mission.label}
            </option>
          ))}
        </Select>
      </Field>

      <div aria-live="assertive">{result && <Outcome key={result.id} result={result} />}</div>

      <Scanner onCode={send} />

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const code = String(new FormData(form).get("code") ?? "");
          send(code).then(() => form.reset());
        }}
      >
        <Field id="manual-code" label={t.manual}>
          <span className="flex gap-2">
            <Input
              id="manual-code"
              name="code"
              dir="ltr"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="AJAS-7F3A21"
              className="uppercase tabular-nums rtl:text-end"
            />
            <Button type="submit" variant="ink" className="h-12 px-6" pending={busy}>
              {t.submit}
            </Button>
          </span>
        </Field>
      </form>
    </div>
  );
}

function Outcome({ result }: { result: CheckInResult }) {
  const style = {
    success: { box: "bg-brand-green text-white", icon: CircleCheck },
    repeat: { box: "bg-obsidian text-white", icon: History },
    problem: { box: "bg-brand-red text-white", icon: CircleAlert },
  }[result.tone];
  return (
    <p className={cn("step-in flex items-center gap-3 rounded-xl p-4 text-lg font-extrabold", style.box)}>
      <style.icon aria-hidden className="size-8 shrink-0" />
      <span>{result.message}</span>
    </p>
  );
}

function Scanner({ onCode }: { onCode: (code: string) => void }) {
  const t = useAdminText().checkIn;
  const [camera, setCamera] = useState<CameraState>("off");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream>(undefined);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = undefined;
  }, []);

  useEffect(() => stop, [stop]);

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia) return setCamera("unavailable");
    setCamera("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) return stop();
      video.srcObject = stream;
      await video.play();
      setCamera("on");
    } catch (error) {
      stop();
      setCamera(error instanceof DOMException && error.name === "NotAllowedError" ? "denied" : "unavailable");
    }
  };

  // While the camera runs, look for a member code a few times per second.
  useEffect(() => {
    if (camera !== "on") return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let last = { code: "", at: 0 };

    const run = async () => {
      const { default: readQr } = await import("jsqr");
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return;

      const look = () => {
        if (!active) return;
        const video = videoRef.current;
        if (video && video.videoWidth) {
          const scale = Math.min(1, SCAN_SIZE / Math.max(video.videoWidth, video.videoHeight));
          canvas.width = Math.round(video.videoWidth * scale);
          canvas.height = Math.round(video.videoHeight * scale);
          context.drawImage(video, 0, 0, canvas.width, canvas.height);
          const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
          const found = readQr(data, width, height, { inversionAttempts: "dontInvert" })?.data;
          if (found) {
            const code = MEMBER_CODE_PATTERN.exec(found.toUpperCase())?.[0] ?? found.slice(0, 40);
            // The same card stays in view for a while; only count it once.
            if (code !== last.code || Date.now() - last.at > 5000) onCode(code);
            last = { code, at: Date.now() };
          }
        }
        timer = setTimeout(look, 160);
      };
      look();
    };
    run();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [camera, onCode]);

  const problem = camera === "denied" ? t.denied : camera === "unavailable" ? t.unavailable : null;

  return (
    <div className="overflow-hidden rounded-xl bg-obsidian text-white">
      <div className={cn("relative aspect-square sm:aspect-4/3", camera !== "on" && "hidden")}>
        <video ref={videoRef} muted playsInline className="absolute inset-0 size-full object-cover" />
        <div aria-hidden className="absolute inset-0 m-auto size-3/5 max-w-72 rounded-xl border-4 border-white/85" />
      </div>
      <div className="flex flex-col items-center gap-4 p-5 text-center">
        {camera !== "on" && !problem && <ScanLine aria-hidden className="mt-3 size-12 text-white/80" strokeWidth={1.5} />}
        {problem && <CameraOff aria-hidden className="mt-3 size-12 text-white/80" strokeWidth={1.5} />}
        <p className="max-w-sm font-semibold">{problem ?? (camera === "on" ? t.aim : t.idle)}</p>
        {camera === "on" ? (
          <button
            type="button"
            onClick={() => {
              stop();
              setCamera("off");
            }}
            className="min-h-11 rounded-lg border border-white/40 px-5 font-bold hover:bg-white/10 focus-visible:outline-white"
          >
            {t.stop}
          </button>
        ) : (
          <button
            type="button"
            onClick={start}
            disabled={camera === "starting"}
            className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-white px-6 font-bold text-ink hover:bg-surface-muted focus-visible:outline-white disabled:opacity-70"
          >
            <Camera aria-hidden className="size-5" />
            {camera === "starting" ? t.starting : t.start}
          </button>
        )}
      </div>
    </div>
  );
}
