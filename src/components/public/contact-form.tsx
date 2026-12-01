"use client";

import * as React from "react";
import { CheckCircle2, Loader2, Mail, Send } from "lucide-react";
import { toast } from "sonner";
import { sendContactEmailAction } from "@/server/actions/contact";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ContactForm({ recipientEmail }: { recipientEmail?: string | null }) {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [website, setWebsite] = React.useState("");
  const [isSending, setIsSending] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [fallbackMailto, setFallbackMailto] = React.useState<string | null>(null);

  const targetEmail = recipientEmail?.trim() || "photobygautham@gmail.com";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    setFallbackMailto(null);

    const res = await sendContactEmailAction({
      name,
      email,
      subject,
      message,
      website,
    });

    setIsSending(false);
    if (res.ok) {
      setSent(true);
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
      toast.success("Message sent! Thank you for reaching out.");
      return;
    }

    if (res.notConfigured && res.mailtoUrl) {
      setFallbackMailto(res.mailtoUrl);
    }
    toast.error(res.error ?? "Unable to send message right now.");
  };

  if (sent) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-center">
        <CheckCircle2 className="mx-auto mb-3 h-8 w-8 text-emerald-500" />
        <h3 className="text-base font-medium">Message Sent</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Thanks for getting in touch — your note has been delivered to {targetEmail}.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => setSent(false)}
        >
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Honeypot field hidden from human users */}
      <div className="sr-only" aria-hidden="true">
        <Label htmlFor="contact-website">Website</Label>
        <Input
          id="contact-website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="contact-name">Name</Label>
          <Input
            id="contact-name"
            required
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contact-email-input">Email</Label>
          <Input
            id="contact-email-input"
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contact-subject">Subject (optional)</Label>
        <Input
          id="contact-subject"
          placeholder="Print inquiry, shoot booking, hello..."
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contact-message">Message</Label>
        <Textarea
          id="contact-message"
          rows={5}
          required
          minLength={5}
          placeholder="Tell me about your project or inquiry..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>

      {fallbackMailto && (
        <div className="rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
          <p className="mb-2">
            Direct server email delivery is not configured yet. You can open your email
            client pre-filled to send to {targetEmail}:
          </p>
          <a
            href={fallbackMailto}
            className={buttonVariants({ variant: "outline", size: "xs" })}
          >
            <Mail className="mr-1.5 h-3.5 w-3.5" />
            Open Email App
          </a>
        </div>
      )}

      <Button type="submit" disabled={isSending} className="w-full sm:w-auto">
        {isSending ? (
          <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
        ) : (
          <Send className="mr-1.5 h-4 w-4" />
        )}
        Send Message
      </Button>
    </form>
  );
}
