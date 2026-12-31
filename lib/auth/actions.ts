"use server";
import { redirect } from "next/navigation";
import { createClient } from "../supabase/server";

export async function signOut() {
  const { error } = await (await createClient()).auth.signOut({ scope: "local" });
  if (error) throw new Error("Could not log out");
  redirect("/");
}
