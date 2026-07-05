import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const onboardingSchema = z.object({
  brand_voice_notes: z.string().min(1),
  voice_samples: z.array(z.string().min(10)).max(3).optional(),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: z.infer<typeof onboardingSchema>;
  try {
    body = onboardingSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { error: userError } = await supabase
    .from("users")
    .update({ brand_voice_notes: body.brand_voice_notes })
    .eq("id", user.id);

  if (userError) {
    return NextResponse.json({ error: userError.message }, { status: 400 });
  }

  if (body.voice_samples?.length) {
    const samples = body.voice_samples.map((text) => ({
      user_id: user.id,
      sample_text: text,
      source: "manual_upload" as const,
    }));

    await supabase.from("voice_samples").insert(samples);
  }

  return NextResponse.json({ success: true });
}
