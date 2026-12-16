"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { completeLessonWithReward, setActiveLesson } from "@/modules/curriculum/persistent-progress";
import { AssessmentComplete, AssessmentProgress } from "@/components/learning/assessment-tools";
import { LessonCompletion } from "@/components/learning/lesson-completion";
import "./sound-listening.css";

const stages = ["Discover", "Understand", "Experiment", "Apply", "Master"];
const apply = [
  { prompt: "Sound begins when…", choices: ["Something vibrates", "A note gets louder", "A sound has a name"], answer: 0, explain: "A vibrating source sets nearby air in motion, creating sound waves." },
  { prompt: "A higher pitch is made by…", choices: ["Faster vibration", "Bigger amplitude", "Longer silence"], answer: 0, explain: "More cycles each second means a higher frequency and a higher perceived pitch." },
  { prompt: "A louder sound is most directly related to…", choices: ["Greater wave amplitude", "Higher frequency", "A different note name"], answer: 0, explain: "Amplitude describes the size of a wave and relates to how loud it sounds." },
];
const mastery = [
  { prompt: "Two tones have the same frequency, but one has a larger amplitude. What changes?", choices: ["Loudness", "Pitch", "Both pitch and note name"], answer: 0, explain: "With frequency held constant, increasing amplitude makes the tone louder, not higher." },
  { prompt: "A sound wave completes more cycles each second. What do you hear?", choices: ["A higher pitch", "A louder sound only", "A longer note"], answer: 0, explain: "More cycles per second means higher frequency, which we hear as higher pitch." },
];

export default function SoundListeningLesson() {
  const context = useRef<AudioContext | null>(null);
  const voice = useRef<OscillatorNode | null>(null);
  const [stage, setStage] = useState(0);
  const [frequency, setFrequency] = useState(330);
  const [amplitude, setAmplitude] = useState(0.12);
  const [playedDiscovery, setPlayedDiscovery] = useState(false);
  const [playedExperiment, setPlayedExperiment] = useState(false);
  const [question, setQuestion] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correct, setCorrect] = useState(false);
  const [assessmentDone, setAssessmentDone] = useState(false);
  const [completion, setCompletion] = useState<{ earnedXP: number; totalXP: number } | null>(null);
  const [message, setMessage] = useState("");
  const questions = stage === 3 ? apply : mastery;
  const item = questions[question];

  useEffect(() => {
    setActiveLesson("sound-listening");
    return () => { voice.current?.stop(); void context.current?.close(); };
  }, []);

  const playTone = async (hz: number, level: number, duration = 0.7) => {
    try {
      const AudioContextConstructor = window.AudioContext;
      if (!AudioContextConstructor) throw new Error("Audio is unavailable in this browser.");
      const audio = context.current ?? (context.current = new AudioContextConstructor());
      if (audio.state !== "running") await audio.resume();
      voice.current?.stop();
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const now = audio.currentTime;
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(hz, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, level), now + 0.025);
      gain.gain.setValueAtTime(Math.max(0.001, level), now + Math.max(0.04, duration - 0.12));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      oscillator.connect(gain); gain.connect(audio.destination);
      oscillator.start(now); oscillator.stop(now + duration + 0.02);
      voice.current = oscillator;
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); if (voice.current === oscillator) voice.current = null; };
      setMessage("");
      return true;
    } catch {
      setMessage("Audio could not start. Check your device volume and try again.");
      return false;
    }
  };
  const discover = async (pair: "pitch" | "loudness") => {
    const first = pair === "pitch" ? [220, 440] : [330, 330];
    const levels = pair === "loudness" ? [0.045, 0.18] : [0.11, 0.11];
    await playTone(first[0], levels[0], 0.55);
    window.setTimeout(() => { void playTone(first[1], levels[1], 0.55); }, 700);
    setPlayedDiscovery(true);
  };
  const submit = (index: number) => {
    if (correct) return;
    setSelected(index);
    setCorrect(index === item.answer);
    setMessage(index === item.answer ? item.explain : "Not quite. Try again and focus on what changed in the sound.");
  };
  const advance = () => {
    if (!correct) return;
    setSelected(null); setCorrect(false); setMessage("");
    if (question + 1 < questions.length) setQuestion(question + 1);
    else if (stage === 3) { setQuestion(0); setStage(4); }
    else setAssessmentDone(true);
  };
  const finish = () => {
    const result = completeLessonWithReward("sound-listening");
    setCompletion({ earnedXP: result.earnedXP, totalXP: result.progress.totalXP });
  };
  const waveY = (x: number) => 42 - Math.sin(x * Math.PI * 2 * (frequency / 220)) * (8 + amplitude * 100);

  return <main className="sound-lesson">
    <header className="sound-header"><Link href="/" aria-label="ARPEGGIO home"><Image src="/brand/arpeggio-logo.png" width={204} height={68} alt="ARPEGGIO" priority /></Link><Link href="/learn/foundations">← Foundations</Link></header>
    {!completion ? <>
      <section className="sound-intro"><p>Music Foundations · Listening</p><h1>Sound and Listening</h1><span>Listen closely. Notice what moves, what changes, and what stays the same.</span></section>
      <nav className="sound-stages" aria-label="Lesson stages">{stages.map((name, index) => <span className={stage === index ? "current" : index < stage ? "done" : ""} key={name}><i>{index < stage ? "✓" : index + 1}</i>{name}</span>)}</nav>
      <section className="sound-stage" aria-live="polite">
        <p className="sound-kicker">Stage 0{stage + 1} · {stages[stage]}</p>
        {stage === 0 && <><h2>Two changes. Can you hear the difference?</h2><p>First, hear a tone rise. Then hear the same tone become louder. Notice which change makes it feel higher.</p><div className="sound-actions"><button onClick={() => void discover("pitch")}>Hear pitch change</button><button className="soft" onClick={() => void discover("loudness")}>Hear loudness change</button></div><p className="sound-feedback" aria-live="polite">{message}</p><button disabled={!playedDiscovery} onClick={() => { setStage(1); setMessage(""); }}>I heard a difference →</button></>}
        {stage === 1 && <><h2>Sound starts with vibration.</h2><p>A vibrating object nudges nearby air back and forth. That movement travels as a sound wave and reaches your ears.</p><div className="sound-explain"><div><strong>Frequency</strong><span>How many wave cycles happen each second. We hear frequency as pitch: faster cycles sound higher.</span></div><div><strong>Amplitude</strong><span>How large the wave is. A larger amplitude generally sounds louder; it does not make the pitch higher.</span></div></div><button onClick={() => { setStage(2); setPlayedExperiment(false); }}>Explore the wave →</button></>}
        {stage === 2 && <><h2>Change one thing at a time.</h2><p>Adjust the wave, hear the tone, and watch the drawing respond. Frequency changes pitch; amplitude changes loudness.</p><div className="sound-wave" aria-label={`Illustration of a ${frequency} hertz sound wave`}><svg viewBox="0 0 320 84" role="img" aria-hidden="true"><path d={`M ${Array.from({length:161},(_,i)=>`${i*2} ${waveY(i/160)}`).join(" L ")}`} /></svg></div><div className="sound-control"><label>Frequency <strong>{frequency} Hz</strong><input type="range" min="110" max="880" step="10" value={frequency} onChange={e=>{setFrequency(Number(e.target.value));setPlayedExperiment(false)}} /></label><label>Amplitude <strong>{Math.round(amplitude*100)}%</strong><input type="range" min="0.03" max="0.22" step="0.01" value={amplitude} onChange={e=>{setAmplitude(Number(e.target.value));setPlayedExperiment(false)}} /></label></div><div className="sound-actions"><button onClick={async()=>setPlayedExperiment(await playTone(frequency,amplitude))}>▶ Hear this sound</button><button className="soft" onClick={async()=>{await playTone(frequency,amplitude);window.setTimeout(()=>void playTone(frequency*2,amplitude),800);setPlayedExperiment(true)}}>Compare with a higher pitch</button></div><p className="sound-feedback" aria-live="polite">{message}</p><button disabled={!playedExperiment} onClick={()=>{setStage(3);setQuestion(0)}}>Try what you learned →</button></>}
        {(stage === 3 || stage === 4) && !assessmentDone && <><AssessmentProgress current={question+1} total={questions.length} completed={question+(correct?1:0)} label={stage===3?"Listening challenge":"Mastery check"}/><h2>{item.prompt}</h2><div className="sound-answers">{item.choices.map((choice,index)=><button key={choice} disabled={correct} aria-pressed={selected===index} className={selected===index?(correct?"correct":"incorrect"):""} onClick={()=>submit(index)}>{choice}</button>)}</div><p className={`sound-feedback ${correct?"success":selected!==null?"error":""}`} aria-live="polite">{message}</p><button disabled={!correct} onClick={advance}>{question+1<questions.length?"Next question →":stage===3?"Continue to Master →":"See your result →"}</button></>}
        {stage===4&&assessmentDone&&<AssessmentComplete title="You can listen for what changed." message="You connected vibration, wave frequency and amplitude to the differences you hear." onContinue={finish}/>}
      </section>
    </> : <LessonCompletion lesson="sound-listening" concept="sound and listening" earnedXP={completion.earnedXP} totalXP={completion.totalXP}/>}
  </main>;
}
