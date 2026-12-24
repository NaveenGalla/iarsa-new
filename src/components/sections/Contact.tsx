"use client";

import { Suspense, useState, FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { AtSign, MapPin, MessageCircle, Phone, Mail, Clock } from "lucide-react";
import Link from "next/link";
import { PROGRAMS } from "@/data/programs";
import { SITE } from "@/data/site";
import { GENERAL_ENQUIRY, telLink, whatsappLink } from "@/shared/contact";

const CLASSES = [...PROGRAMS.map((program) => program.title), "Slalom"];

const defaultMessage = (program: string) =>
  program
    ? `Could you share availability and enrolment details for ${program}?`
    : "";

function EnquiryForm({ selected }: { selected: string }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [program, setProgram] = useState(selected);
  // Until the visitor writes their own message, it follows the chosen class.
  const [written, setWritten] = useState<string | null>(null);
  const message = written ?? defaultMessage(program);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const programLine = program ? `\nProgram interest: ${program}` : "";
    window.open(
      whatsappLink(`Hi! I'm ${name} (${phone}).${programLine}\n\n${message}`),
      "_blank",
    );
  };

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Parent or guardian name
        <input
          autoComplete="name"
          required
          id="contact-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
        />
      </label>
      <label>
        Phone number
        <input
          autoComplete="tel"
          type="tel"
          id="contact-phone"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+91"
        />
      </label>
      <label>
        Program interest
        <select
          id="contact-program"
          value={program}
          onChange={(e) => setProgram(e.target.value)}
        >
          <option value="">Not sure yet</option>
          {CLASSES.map((title) => (
            <option key={title}>{title}</option>
          ))}
        </select>
      </label>
      <label>
        Message
        <textarea
          id="contact-message"
          rows={3}
          required
          value={message}
          onChange={(e) => setWritten(e.target.value)}
          placeholder="Which sessions have space this week?"
        />
      </label>
      <button type="submit" className="btn">
        Open WhatsApp ↗
      </button>
    </form>
  );
}

function PrefilledEnquiryForm() {
  const requested = useSearchParams().get("program") ?? "";
  return (
    <EnquiryForm selected={CLASSES.includes(requested) ? requested : ""} />
  );
}

export function Contact() {
  return (
    <section className="join wrap">
      <div className="enquire">
        <span className="kicker">
          <i />
          Enrolment &amp; enquiries
        </span>
        <h1>Join IARSA.</h1>
        <p>
          Choose a class and tell us about your skating experience. You can
          review the message in WhatsApp before sending.
        </p>
        <div className="quickContact">
          <a
            className="btn"
            href={whatsappLink(GENERAL_ENQUIRY)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle aria-hidden="true" /> WhatsApp
          </a>
          <a className="btn" href={telLink(SITE.phone)}>
            <Phone aria-hidden="true" /> Call
          </a>
          <span>or fill in the form</span>
        </div>
        {/* The blank form is in the static HTML; the URL is only known in the browser. */}
        <Suspense fallback={<EnquiryForm selected="" />}>
          <PrefilledEnquiryForm />
        </Suspense>
      </div>
      <aside id="visit">
        <iframe
          src={SITE.mapEmbed}
          title="IARSA location map"
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
        <div>
          <h2>Visit the rink.</h2>
          <a
            href={SITE.mapLink}
          >
            <MapPin />
            {SITE.address} ↗
          </a>
          <Link href="/programs">
            <Clock />
            Weekly schedule ↗
          </Link>
          {[SITE.phone, SITE.phone2].map((num) => (
            <a key={num} href={telLink(num)}>
              <Phone />
              {num}
            </a>
          ))}
          <a href={"mailto:" + SITE.email}>
            <Mail />
            {SITE.email}
          </a>
          <a href={SITE.instagram}>
            <AtSign />
            Instagram ↗
          </a>
        </div>
      </aside>
    </section>
  );
}
