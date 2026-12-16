"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { midiToNote, parseNote, constructScale, identifyInterval, SCALE_DEFINITIONS } from "@/modules/music";
import type { PianoNote } from "@/modules/music";
import { PianoAudioEngine } from "@/modules/music/audio-engine";
import { completeLessonWithReward, setActiveLesson, type LessonId } from "@/modules/curriculum/persistent-progress";
import { AssessmentComplete, AssessmentProgress } from "@/components/learning/assessment-tools";
import { LessonCompletion } from "@/components/learning/lesson-completion";
import "./foundation-extra.css";

type Question = { prompt: string; choices: readonly string[]; answer: number; explanation: string; notes?: readonly number[] };
type LessonDefinition = {
  title: string; concept: string; intro: string; discover: string; explanation: string; experiment: string;
  activity: "listen" | "distance" | "scale" | "pulse" | "tempo" | "rhythm";
  questions: readonly Question[]; mastery: readonly Question[];
};

export const FOUNDATION_LESSONS = {
  "sound-listening": {
    title: "Sound and Listening", concept: "Listening", intro: "Music begins with noticing. Listen for what changes, what stays, and what draws your ear.", discover: "Hear the same notes played softly, then with a pause between them.", explanation: "Listening closely means comparing one quality at a time: a sound can be higher, longer, louder, or have a different tone.", experiment: "Play a short phrase and notice its shape.", activity: "listen",
    questions: [
      { prompt: "Two sounds differ in how high they feel. What changed?", choices: ["Pitch", "Duration", "The note's spelling"], answer: 0, explanation: "Pitch is how high or low a sound feels.", notes: [60, 67] },
      { prompt: "A sound lasts longer, but stays at the same height. What changed?", choices: ["Duration", "Pitch", "The note name"], answer: 0, explanation: "Duration describes how long a sound lasts.", notes: [60, 60] },
      { prompt: "What is a useful way to compare two sounds?", choices: ["Notice one change at a time", "Guess before listening", "Ignore what repeats"], answer: 0, explanation: "Focusing on one quality makes a comparison easier to hear.", notes: [60, 64] },
    ], mastery: [
      { prompt: "A sound becomes higher. Which quality changed?", choices: ["Pitch", "Duration", "Silence"], answer: 0, explanation: "A rise in pitch means the sound feels higher.", notes: [60, 72] },
      { prompt: "Why listen to a sound more than once?", choices: ["To notice details and compare", "To change its note name", "To make it louder automatically"], answer: 0, explanation: "Repeated listening helps you notice what changed and what stayed.", notes: [62, 62] },
    ],
  },
  "note-relationships": {
    title: "Note Relationships", concept: "Relationships", intro: "Notes can sit close together or far apart. Hear the space between them before learning its name.", discover: "Listen to a pair. Keep the first note in mind as the second moves.", explanation: "A note relationship compares two pitches. Moving either note changes the distance you hear between them.", experiment: "Choose a starting note, then move its partner and compare the sound.", activity: "distance",
    questions: [
      { prompt: "Which pair is closer in pitch?", choices: ["C4 and D4", "C4 and G4", "C4 and C5"], answer: 0, explanation: "C4 to D4 is a smaller pitch distance than the other pairs.", notes: [60, 62] },
      { prompt: "If the second note moves higher, what changes?", choices: ["The distance between the pair", "The first note", "The instrument"], answer: 0, explanation: "The relationship depends on both pitches, so moving one changes their distance.", notes: [60, 65] },
      { prompt: "Which pair uses the same note name at two heights?", choices: ["C4 and C5", "C4 and D4", "C4 and G4"], answer: 0, explanation: "Both notes are C, with the second in a higher register.", notes: [60, 72] },
    ], mastery: [
      { prompt: "C4–G4 feels farther than C4–D4 because…", choices: ["G4 is farther in pitch", "G4 is louder by definition", "D4 is a rest"], answer: 0, explanation: "The pitch distance from C to G is wider than from C to D.", notes: [60, 67] },
      { prompt: "A musical relationship is heard by…", choices: ["Comparing the notes together", "Reading their colour", "Counting the instrument's strings"], answer: 0, explanation: "The relationship is the sound of one pitch compared with another.", notes: [60, 64] },
    ],
  },
  intervals: {
    title: "Intervals", concept: "Intervals", intro: "Musicians give names to the distance between two notes. Hear the pair first, then connect its sound to a name.", discover: "Play a note and its partner. Notice whether the second feels near or far.", explanation: "An interval is the musical distance between two pitches. Its name describes a relationship, not a new kind of sound.", experiment: "Move the second pitch and hear the interval change.", activity: "distance",
    questions: [
      { prompt: "C4 up to G4 is called…", choices: ["A perfect fifth", "A second", "An octave"], answer: 0, explanation: "C to G is a perfect fifth: seven semitone steps.", notes: [60, 67] },
      { prompt: "C4 up to E4 is…", choices: ["A major third", "A perfect fifth", "A semitone"], answer: 0, explanation: "C to E is a major third.", notes: [60, 64] },
      { prompt: "C4 up to C5 is…", choices: ["An octave", "A third", "A second"], answer: 0, explanation: "The same note name one register higher makes an octave.", notes: [60, 72] },
    ], mastery: [
      { prompt: "Which distance is wider?", choices: ["C4 to G4", "C4 to D4", "They are equal"], answer: 0, explanation: "C to G spans a larger pitch distance than C to D.", notes: [60, 67] },
      { prompt: "An interval describes…", choices: ["The distance between two pitches", "How long a song is", "How loud a note is"], answer: 0, explanation: "Intervals are relationships between pitches.", notes: [60, 64] },
    ],
  },
  "basic-scales": {
    title: "Basic Scales", concept: "Scales", intro: "A scale is a set of notes arranged around a home note. Follow its pattern, then listen as it returns home.", discover: "Hear a familiar rising pattern that circles back to its first note.", explanation: "A scale selects notes in an order. The first note is its home note, also called the root.", experiment: "Choose a home note and explore the major scale built by the Music Engine.", activity: "scale",
    questions: [
      { prompt: "Which note is home in a C major scale?", choices: ["C", "F", "A"], answer: 0, explanation: "C is the root, or home note, of C major.", notes: [60, 64, 67, 72] },
      { prompt: "What makes a scale sound like a pattern?", choices: ["Selected notes in an order", "Every note at once", "Random silences only"], answer: 0, explanation: "A scale is an organized sequence of pitches.", notes: [60, 62, 64, 67] },
      { prompt: "An ascending C major scale comes home at…", choices: ["C, higher", "F, lower", "A, unchanged"], answer: 0, explanation: "The scale spans from C to the next C.", notes: [60, 72] },
    ], mastery: [
      { prompt: "Which is the C major note order?", choices: ["C D E F G A B", "C D E G A B D", "A C E F G B C"], answer: 0, explanation: "C major uses the natural notes C through B before returning to C." },
      { prompt: "The home note of a scale is its…", choices: ["Root", "Rest", "Tempo"], answer: 0, explanation: "The root is the note the scale is built around." },
    ],
  },
  pulse: {
    title: "Pulse", concept: "Pulse", intro: "Many songs have a steady beat beneath changing melodies. Find that regular heartbeat by tapping along.", discover: "Tap evenly as the sound repeats. Keep the beat going even when you hear a pause.", explanation: "The pulse is the steady beat you can tap along with. Notes may change while the pulse continues underneath.", experiment: "Tap the four glowing beats, then listen at a different pace.", activity: "pulse",
    questions: [
      { prompt: "The steady beat underneath music is called the…", choices: ["Pulse", "Melody", "Chord"], answer: 0, explanation: "Pulse is the regular beat you can tap along with." },
      { prompt: "A melody pauses. Can the pulse continue?", choices: ["Yes", "No, it always stops", "Only if notes are loud"], answer: 0, explanation: "The pulse can continue through rests and changing melodies." },
      { prompt: "Which tapping feels like a steady pulse?", choices: ["Evenly spaced taps", "Three taps then a long pause", "Random spacing"], answer: 0, explanation: "A pulse repeats at an even spacing." },
    ], mastery: [
      { prompt: "What can keep time moving beneath a melody?", choices: ["Pulse", "Note spelling", "Instrument colour"], answer: 0, explanation: "Pulse is a steady beat beneath musical events." },
      { prompt: "Does every note have to land on a pulse?", choices: ["No", "Yes", "Only high notes"], answer: 0, explanation: "Rhythms can place notes between beats or leave beats quiet." },
    ],
  },
  tempo: {
    title: "Tempo", concept: "Tempo", intro: "A pulse can move slowly or quickly. Tempo describes how fast that steady beat travels.", discover: "Listen to one beat at two different speeds and feel how the same pulse changes character.", explanation: "Tempo is the speed of a steady pulse. Beats per minute (BPM) count how many beats happen in one minute.", experiment: "Set the beat speed yourself and listen to how it feels.", activity: "tempo",
    questions: [
      { prompt: "Tempo tells you…", choices: ["How fast the pulse moves", "Which note is highest", "How many instruments play"], answer: 0, explanation: "Tempo describes the speed of the beat." },
      { prompt: "At 120 BPM compared with 60 BPM, the pulse is…", choices: ["Faster", "Slower", "The same speed"], answer: 0, explanation: "120 beats per minute is twice as many beats in the same time." },
      { prompt: "If the pulse slows down, the tempo…", choices: ["Decreases", "Increases", "Becomes a note name"], answer: 0, explanation: "A slower pulse means a lower tempo." },
    ], mastery: [
      { prompt: "Which pulse is faster?", choices: ["100 BPM", "70 BPM", "They are equal"], answer: 0, explanation: "More beats each minute means a faster tempo." },
      { prompt: "Can a rhythm feel different at a new tempo?", choices: ["Yes", "No", "Only with new notes"], answer: 0, explanation: "Changing tempo changes speed even when the pattern stays the same." },
    ],
  },
  "basic-rhythm": {
    title: "Basic Rhythm", concept: "Rhythm", intro: "Rhythm is the pattern of sounds and silences around a pulse. Feel the beat, then notice when notes land or leave space.", discover: "Hear a short pattern: sound, sound, space, sound. The quiet moment belongs to the rhythm too.", explanation: "Rhythm organizes sounds and rests over time. A rest is a planned moment of silence.", experiment: "Build your own four-beat pattern by turning beats on and off, then play it.", activity: "rhythm",
    questions: [
      { prompt: "A rest in a rhythm means…", choices: ["A planned moment of silence", "A louder note", "The end of the beat"], answer: 0, explanation: "A rest creates an intentional space in a pattern." },
      { prompt: "Which pattern contains a rest?", choices: ["Tap, tap, silence, tap", "Tap, tap, tap, tap", "Tap continuously"], answer: 0, explanation: "The quiet moment is a rest." },
      { prompt: "Rhythm is made from…", choices: ["Sounds and spaces in time", "Only note names", "Only high pitches"], answer: 0, explanation: "Rhythm shapes when sounds happen and when silence happens." },
    ], mastery: [
      { prompt: "Why include a rest?", choices: ["Silence shapes the pattern", "It changes pitch", "It removes the pulse"], answer: 0, explanation: "Silence gives a rhythm contrast and shape." },
      { prompt: "What does a rhythm organize?", choices: ["Sounds and silences in time", "Instrument colours", "Note names only"], answer: 0, explanation: "Rhythm is the arrangement of events and spaces over time." },
    ],
  },
} as const satisfies Record<string, LessonDefinition>;

export type FoundationExtraId = keyof typeof FOUNDATION_LESSONS;
const stages = ["Discover", "Understand", "Experiment", "Apply", "Master"] as const;
const noteForMidi = (midi: number): PianoNote => {
  const note = midiToNote(midi);
  return { ...note, midi, frequency: note.frequency!, key: note.spelling, displayName: note.spelling, accidental: note.alteration === 0 ? "natural" : "sharp" };
};
const noteNames = ["C", "D", "E", "F", "G", "A", "B"] as const;
const distanceSteps = [2, 4, 7] as const;

export function FoundationExtraLesson({ conceptId, config }: { conceptId: FoundationExtraId; config: (typeof FOUNDATION_LESSONS)[FoundationExtraId] }) {
  const engine = useRef<PianoAudioEngine | null>(null);
  engine.current ??= new PianoAudioEngine();
  const playbackRun = useRef(0);
  const [stage, setStage] = useState(0);
  const [question, setQuestion] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [correct, setCorrect] = useState(false);
  const [played, setPlayed] = useState(false);
  const [selected, setSelected] = useState(0);
  const [tempo, setTempo] = useState(80);
  const [beats, setBeats] = useState([true, true, false, true]);
  const [experimentReady, setExperimentReady] = useState(false);
  const [assessmentFinished, setAssessmentFinished] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [completion, setCompletion] = useState<{ earnedXP: number; totalXP: number } | null>(null);
  const quiz = stage === 3 ? config.questions : config.mastery;
  const item: Question | undefined = quiz[question];
  const questionsComplete = stage === 3 ? config.questions.length : config.mastery.length;

  useEffect(() => { setActiveLesson(conceptId as LessonId); return () => { playbackRun.current += 1; void engine.current?.dispose(); }; }, [conceptId]);
  const play = async (midis: readonly (number | null)[], duration = .32, spacing = duration * .72) => {
    const run = ++playbackRun.current;
    setFeedback("");
    try {
      const audio = engine.current!;
      await audio.enable();
      if (run !== playbackRun.current) return;
      audio.stopVoices("manual");
      for (const midi of midis) {
        if (run !== playbackRun.current) return;
        if (midi !== null) audio.play(noteForMidi(midi), duration, "manual");
        await new Promise((resolve) => window.setTimeout(resolve, spacing * 1000));
      }
      if (run !== playbackRun.current) return;
      setPlayed(true);
    } catch {
      if (run !== playbackRun.current) return;
      setFeedback("Sound is unavailable right now. You can continue exploring the pattern visually.");
      setPlayed(true);
    }
  };
  const beginQuestions = () => { setQuestion(0); setAnswer(null); setCorrect(false); setFeedback(""); setStage(3); };
  const answerQuestion = (index: number) => {
    if (correct || !item) return;
    setAnswer(index);
    if (index === item.answer) { setCorrect(true); setFeedback(item.explanation); }
    else setFeedback("Not quite. Listen or look at the pattern again, then try another answer.");
  };
  const next = () => {
    if (!correct) return;
    setFeedback(""); setAnswer(null); setCorrect(false);
    if (question + 1 < questionsComplete) setQuestion(question + 1);
    else if (stage === 3) { setStage(4); setQuestion(0); }
    else setAssessmentFinished(true);
  };
  const complete = () => {
    const result = completeLessonWithReward(conceptId as LessonId);
    setCompletion({ earnedXP: result.earnedXP, totalXP: result.progress.totalXP });
  };
  const experimentPattern = () => {
    switch (config.activity) {
      case "listen": return [60, 64, 67, 64, 60];
      case "distance": return [60, 60 + distanceSteps[selected]!];
      case "scale": return constructScale(parseNote(`${noteNames[selected]}4`), SCALE_DEFINITIONS.major).notes.map((note) => note.midi!);
      case "tempo": case "pulse": return Array.from({ length: 4 }, () => 60);
      case "rhythm": return beats.map((active, index) => active ? 60 + (index === 2 ? 4 : 0) : null);
    }
  };
  const playExperiment = () => {
    setExperimentReady(true);
    const beatSeconds = 60 / tempo;
    void play(experimentPattern(), config.activity === "tempo" || config.activity === "pulse" ? beatSeconds * .78 : .3, config.activity === "tempo" || config.activity === "pulse" || config.activity === "rhythm" ? beatSeconds : .22);
  };

  return <main className="extra-lesson">
    <header className="extra-header"><Link href="/" aria-label="ARPEGGIO home"><Image src="/brand/arpeggio-logo.png" width={204} height={68} alt="ARPEGGIO" priority /></Link><Link href="/learn/foundations">← Foundations</Link></header>
    <section className="extra-intro"><p className="extra-eyebrow">Music Foundations · {config.concept}</p><h1>{config.title}</h1><p>{config.intro}</p></section>
    {!completion ? <><nav className="extra-stage-nav" aria-label="Lesson stages">{stages.map((name, index) => <span key={name} className={index === stage ? "current" : index < stage ? "done" : ""}><i>{index < stage ? "✓" : index + 1}</i>{name}</span>)}</nav>
      <section className="extra-stage" aria-live="polite">
        <p className="extra-eyebrow">Stage 0{stage + 1} · {stages[stage]}</p>
        {stage === 0 && <><h2>Listen first. What do you notice?</h2><p>{config.discover}</p><div className="extra-discovery"><span className="extra-orbit" aria-hidden="true">⌁</span><button className="extra-primary" onClick={() => void play(config.activity === "distance" ? [60, 67] : config.activity === "scale" ? [60, 64, 67, 72] : config.activity === "rhythm" ? [60, 60, null, 64] : [60, 60, 67])}>▶ Listen to the sound</button></div><p className="extra-feedback" aria-live="polite">{feedback}</p><button className="extra-primary" disabled={!played} onClick={() => { setStage(1); setPlayed(false); setFeedback(""); }}>I noticed something →</button></>}
        {stage === 1 && <><h2>Give what you heard a name.</h2><p>{config.explanation}</p><div className="extra-note-row" aria-label="A musical sound pattern"><span>C</span><span>·</span><span>E</span><span>·</span><span>G</span><span>·</span><span>C</span></div><button className="extra-primary" onClick={() => { setStage(2); setExperimentReady(false); setPlayed(false); }}>Try it yourself →</button></>}
        {stage === 2 && <><h2>Make the sound your own.</h2><p>{config.experiment}</p>
          {(config.activity === "distance" || config.activity === "scale") && <div className="extra-controls"><label>{config.activity === "scale" ? "Choose a home note" : "Move the second note"}<select aria-label={config.activity === "scale" ? "Home note" : "Distance between notes"} value={selected} onChange={(event) => { setSelected(Number(event.target.value)); setExperimentReady(true); setPlayed(false); }}>{config.activity === "scale" ? noteNames.slice(0, 5).map((name, index) => <option key={name} value={index}>{name}</option>) : <><option value={0}>A little closer · C to D</option><option value={1}>A little farther · C to E</option><option value={2}>Farther apart · C to G</option></>}</select></label></div>}
          {(config.activity === "pulse" || config.activity === "tempo") && <div className="extra-controls"><label>Beat speed <strong>{tempo} BPM</strong><input type="range" min="50" max="140" step="5" value={tempo} onChange={(event) => { setTempo(Number(event.target.value)); setExperimentReady(true); setPlayed(false); }} /></label><button className="extra-secondary" onClick={() => { setExperimentReady(true); const beat = 60 / tempo; void play([60, 60, 60, 60], beat * .78, beat); }}>▶ Hear the beat</button></div>}
          {config.activity === "rhythm" && <div className="extra-beat-grid" aria-label="Four beat rhythm pattern">{beats.map((active, index) => <button key={index} className={active ? "active" : ""} aria-pressed={active} onClick={() => { setBeats((current) => current.map((value, i) => i === index ? !value : value)); setExperimentReady(true); setPlayed(false); }}>Beat {index + 1}<i>{active ? "♪" : "·"}</i></button>)}</div>}
          {config.activity === "distance" && <div className="extra-distance" aria-label="Two notes moving apart"><span>{midiToNote(60).spelling}</span><i aria-hidden="true">↔</i><span>{midiToNote(60 + distanceSteps[selected]!).spelling}</span>{config.concept === "Intervals" && <small>{identifyInterval(midiToNote(60), midiToNote(60 + distanceSteps[selected]!)).name}</small>}</div>}
          {config.activity === "scale" && <div className="extra-scale-notes">{experimentPattern().filter((midi): midi is number => midi !== null).map((midi, index) => <span key={`${midi}-${index}`}>{midiToNote(midi).spelling.replace(/\d+$/, "")}</span>)}</div>}
          <p className="extra-feedback" aria-live="polite">{feedback}</p><div className="extra-actions"><button className="extra-primary" onClick={playExperiment}>▶ Play your pattern</button><button className="extra-secondary" disabled={!experimentReady || !played} onClick={beginQuestions}>Use what you heard →</button></div>
        </>}
        {(stage === 3 || stage === 4) && !assessmentFinished && item && <><AssessmentProgress current={question + 1} total={questionsComplete} completed={question + (correct ? 1 : 0)} label={stage === 3 ? "Apply" : "Master"} /><h2 className="extra-question">{item.prompt}</h2>{item.notes && <button className="extra-secondary" onClick={() => void play(item.notes!)}>▶ Hear the notes</button>}<div className="extra-answers">{item.choices.map((choice, index) => <button key={choice} disabled={correct} aria-pressed={answer === index} className={answer === index ? correct ? "correct" : "incorrect" : ""} onClick={() => answerQuestion(index)}>{choice}</button>)}</div><p className={`extra-feedback ${correct ? "success" : answer !== null ? "error" : ""}`} aria-live="polite">{feedback}</p><button className="extra-primary" disabled={!correct} onClick={next}>{question + 1 < questionsComplete ? "Next question →" : stage === 3 ? "Continue to Master →" : "See your result →"}</button></>}
        {stage === 4 && assessmentFinished && <AssessmentComplete title="You understand the idea." message="You listened, experimented, and connected the sound to the concept." onContinue={complete} />}
      </section></> : <LessonCompletion lesson={conceptId as LessonId} concept={config.concept.toLowerCase()} earnedXP={completion.earnedXP} totalXP={completion.totalXP} />}
  </main>;
}
