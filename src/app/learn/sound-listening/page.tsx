import type { Metadata } from "next";
import SoundListeningLesson from "./sound-listening-lesson";

export const metadata: Metadata = { title: "Sound and Listening" };

export default function SoundListeningPage() {
  return <SoundListeningLesson />;
}
