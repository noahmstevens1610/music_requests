import type { Metadata } from "next";
import DifficultyPoll from "./poll";

export const metadata: Metadata = {
  title: "Line Dance Difficulty | Big Iron Country Swing",
  description: "Compare line dances and explore Big Iron's community difficulty rankings.",
};
export default async function Page({searchParams}:{searchParams:Promise<{tab?:string|string[]}>}) { return <DifficultyPoll initialTab={(await searchParams).tab==="rankings"?"rankings":"poll"} />; }
