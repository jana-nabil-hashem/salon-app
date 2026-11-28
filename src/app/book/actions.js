"use server";

import { redirect } from "next/navigation";
import nodemailer from "nodemailer";
import { supabase } from "@/app/lib/supabase";

const SALON_NAME = "Salon Jana";
const TZ = "Asia/Beirut";
// One address only: no spaces, commas or other separators.
const EMAIL_PATTERN = /^[^\s@,;<>()"]+@[^\s@,;<>()"]+\.[^\s@,;<>()"]+$/;

async function sendEmails({ serviceId, staffId, time, name, phone, email }) {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    console.error("Missing GMAIL_USER or GMAIL_APP_PASSWORD in .env.local");
    return;
  }

  const [serviceRes, staffRes] = await Promise.all([
    supabase
      .from("services")
      .select("name, duration_minutes, price")
      .eq("id", serviceId)
      .maybeSingle(),
    supabase.from("staff").select("name").eq("id", staffId).maybeSingle(),
  ]);

  const service = serviceRes.data;
  const stylist = staffRes.data;
  const when = new Date(time);

  const day = when.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: TZ,
  });
  const hour = when.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  });

  const details = [
    `Service: ${service?.name ?? "-"}`,
    `Stylist: ${stylist?.name ?? "-"}`,
    `Date: ${day}`,
    `Time: ${hour}`,
    service ? `Price: $${service.price}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });

  const from = `${SALON_NAME} <${process.env.GMAIL_USER}>`;
  const jobs = [];

  // Confirmation to the customer
  jobs.push(
    transporter.sendMail({
      from,
      to: email,
      subject: `Your booking at ${SALON_NAME} is confirmed`,
      text: `Hi ${name},\n\nYour booking is confirmed.\n\n${details}\n\nSee you soon,\n${SALON_NAME}`,
    })
  );

  // Notification to the salon owner
  if (process.env.OWNER_EMAIL) {
    jobs.push(
      transporter.sendMail({
        from,
        to: process.env.OWNER_EMAIL,
        subject: `New booking: ${name}`,
        text: `New booking\n\nName: ${name}\nPhone: ${phone}\nEmail: ${email}\n\n${details}`,
      })
    );
  }

  const results = await Promise.allSettled(jobs);
  results.forEach((r) => {
    // Log error codes only: full mail errors can contain email addresses.
    if (r.status === "rejected") {
      console.error("Email failed:", r.reason?.code, r.reason?.responseCode);
    }
  });
}

export async function confirmBooking(formData) {
  const serviceId = formData.get("serviceId");
  const staffId = formData.get("staffId");
  const date = formData.get("date");
  const time = formData.get("time");
  const name = formData.get("name");
  const phone = formData.get("phone");
  const email = (formData.get("email") || "").toString().trim();

  // Checked before saving, so a bad email never takes up a time slot.
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    redirect(
      `/book?service=${serviceId}&staff=${staffId}&date=${date}&time=${encodeURIComponent(time)}&error=email`
    );
  }

  const { error } = await supabase.rpc("create_booking", {
    p_staff_id: Number(staffId),
    p_service_id: Number(serviceId),
    p_start: time,
    p_name: name,
    p_phone: phone,
  });

  if (error) {
    let reason = "error";
    if (error.message.includes("slot_unavailable")) reason = "taken";
    if (error.message.includes("invalid_")) reason = "invalid";
    redirect(
      `/book?service=${serviceId}&staff=${staffId}&date=${date}&error=${reason}`
    );
  }

  // The booking is saved. If the email fails, the customer still sees the confirmation.
  try {
    await sendEmails({ serviceId, staffId, time, name, phone, email });
  } catch (e) {
    console.error("Email failed:", e?.code ?? e?.name);
  }

  redirect(
    `/book/confirmed?service=${serviceId}&staff=${staffId}&time=${encodeURIComponent(time)}`
  );
}