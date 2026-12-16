"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { emptyProgress, LESSONS, readProgress, type LearnerProgress } from "@/modules/curriculum/persistent-progress";
import { concepts } from "@/modules/curriculum/data";
import "./foundations.css";

export default function FoundationsPage() {
  const [progress, setProgress] = useState<LearnerProgress>(emptyProgress);
  useEffect(() => {
    const update = () => setProgress(readProgress());
    update(); window.addEventListener("arpeggio-progress", update); window.addEventListener("storage", update);
    return () => { window.removeEventListener("arpeggio-progress", update); window.removeEventListener("storage", update); };
  }, []);
  const completedConcepts = new Set<string>(LESSONS.filter((item) => progress.completedLessons[item.id]).map((item) => item.conceptId));
  const milestones = LESSONS.map((item) => {
    const concept = concepts.find((entry) => entry.id === item.conceptId)!;
    return { ...item, isDone: Boolean(progress.completedLessons[item.id]), available: concept.prerequisiteIds.every((id) => completedConcepts.has(id)) };
  });
  const completed = milestones.filter((item) => item.isDone).length;
  const next = milestones.find((item) => item.available && !item.isDone);

  return <main className="foundations-page">
    <header className="foundations-header"><Link href="/" className="foundations-brand" aria-label="ARPEGGIO home"><Image src="/brand/arpeggio-logo.png" width={204} height={68} alt="ARPEGGIO" priority /></Link><Link href="/#paths" className="foundations-back">← Learning paths</Link></header>
    <section className="foundations-intro"><p className="foundations-eyebrow">Music Foundations</p><h1>Start with the <em>fundamentals.</em></h1><p>Discover the building blocks of music through listening, experimentation and exploration.</p><div className="foundations-progress"><span>{next ? `Next: ${next.title}` : "Foundations complete"}</span><span>{completed} of {milestones.length} explored</span><div><i style={{ width: `${completed / milestones.length * 100}%` }} /></div></div></section>
    <section className="foundations-journey" aria-labelledby="foundations-journey-title"><div className="foundations-section-heading"><p className="foundations-eyebrow">Your learning journey</p><h2 id="foundations-journey-title">One idea leads to another.</h2></div><ol>{milestones.map((item, index) => { const isNext = item === next; return <li key={item.id} className={item.isDone ? "completed" : item.available ? "available" : "upcoming"}><span className="milestone-number">{String(index + 1).padStart(2, "0")}</span><span className="milestone-node" aria-hidden="true" /><div className="milestone-copy"><h3>{item.title}</h3><span>{item.isDone ? "Completed" : item.available ? isNext ? "Next to explore" : "Ready when you are" : "Complete earlier discoveries to unlock"}</span></div>{item.available ? <Link className="milestone-action" href={item.href}>{item.isDone ? "Revisit" : isNext ? "Continue" : "Begin"} ↗</Link> : <span className="milestone-lock" aria-label="Complete prerequisites to unlock">Locked</span>}</li>; })}</ol></section>
    <footer className="foundations-footer">Learning grows one discovery at a time.</footer>
  </main>;
}
