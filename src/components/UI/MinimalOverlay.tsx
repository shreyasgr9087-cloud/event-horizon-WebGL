import { useState, useEffect } from 'react';
import { useStore } from '../../hooks/useStore';
import { useAudio } from '../../hooks/useAudio';
import {
    ACT1_QUOTES,
    ACT2_TUNING,
    ACT2_QUOTES,
    ACT2_CLIMAX_QUOTES,
    ACT3_TUNING,
    ACT3_QUOTES,
    ENDING_TUNING,
} from '../../utils/constants';

function ContinuePrompt({ label, onContinue, className = "top-32" }: { label: string; onContinue: () => void; className?: string }) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const id = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(id);
    }, []);

    return (
        <div
            className={`absolute ${className} flex flex-col items-center justify-center gap-6 pointer-events-auto transition-opacity duration-[1500ms] ease-out ${visible ? 'opacity-100' : 'opacity-0'
                }`}
        >
            {label && (
                <p className="text-white/50 tracking-widest uppercase text-sm font-light select-none">
                    {label}
                </p>
            )}
            <button
                onClick={onContinue}
                className="text-white/40 hover:text-white transition-all duration-700 uppercase tracking-[0.2em] text-xs border border-white/10 hover:border-white/60 hover:bg-white/5 hover:shadow-[0_0_30px_rgba(255,255,255,0.25)] px-8 py-3 rounded-full cursor-pointer"
            >
                Continue
            </button>
        </div>
    );
}

// Remounts (via the `key` passed by the parent) on every new quote, which
// restarts this fade-in — a lightweight crossfade with no animation library.
function QuoteReveal({ text }: { text: string }) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const id = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(id);
    }, []);

    return (
        <p
            className={`text-white/60 text-sm md:text-base font-light tracking-wide italic text-center max-w-md px-6 transition-opacity duration-[1200ms] ease-out ${visible ? 'opacity-100' : 'opacity-0'
                }`}
        >
            {text}
        </p>
    );
}

// Climax text for Act 2's final clicks. Anchored to the bottom like all
// other quotes — never center-screen. Subtle chromatic jitter reads as
// psychological dissonance, not a horror-game jumpscare.
function ClimaxText({ text }: { text: string }) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const showId = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(showId);
    }, []);

    return (
        <div className="absolute bottom-24 left-0 right-0 flex justify-center pointer-events-none">
            <p
                className={`text-white/70 text-sm md:text-base font-light tracking-[0.25em] text-center px-6 transition-opacity duration-[1200ms] ease-out [text-shadow:1px_0_rgba(255,43,107,0.4),-1px_0_rgba(34,230,255,0.4)] ${visible ? 'opacity-100' : 'opacity-0'
                    }`}
            >
                {text}
            </p>
        </div>
    );
}

// Fades in AND settles in scale — reads as "breathing into existence"
// rather than a simple opacity crossfade. Used once, for the ending line.
function BreathingText({ text }: { text: string }) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const id = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(id);
    }, []);

    return (
        <p
            className={`text-white/80 text-lg md:text-xl font-light tracking-[0.15em] text-center select-none transition-all duration-[3000ms] ease-out ${visible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
                }`}
        >
            {text}
        </p>
    );
}

export default function MinimalOverlay() {
    const currentAct = useStore((state) => state.currentAct);
    const nextAct = useStore((state) => state.nextAct);
    const interactionScore = useStore((state) => state.interactionScore);
    const actStartScore = useStore((state) => state.actStartScore);
    const resetExperience = useStore((state) => state.resetExperience);
    const { toggleMute, isAudioMuted } = useAudio();

    const handleBegin = () => {
        nextAct();
    };

    const localScore = interactionScore - actStartScore;

    // ─── Act 1 — quotes only; the "Continue" gate is gone. Act 1 now exits
    // automatically when CuriosityScene's swallow animation finishes. ───
    const isAct1 = currentAct === 'ACT_1_CURIOSITY';
    const quoteIndex = interactionScore - 1;
    const hasQuote = isAct1 && quoteIndex >= 0 && quoteIndex < ACT1_QUOTES.length;

    // ─── Act 2 — unchanged ───────────────────────────────────────────
    const isAct2 = currentAct === 'ACT_2_UNCERTAINTY';
    const act2QuoteIndex = localScore - 1;

    const act2StandardQuote =
        isAct2 && act2QuoteIndex >= 0 && act2QuoteIndex < ACT2_QUOTES.length ? ACT2_QUOTES[act2QuoteIndex] : null;

    const isAct2Climax = isAct2 && act2QuoteIndex >= ACT2_QUOTES.length;
    const act2ClimaxQuote =
        isAct2Climax && act2QuoteIndex < ACT2_TUNING.interactionThreshold
            ? ACT2_CLIMAX_QUOTES[act2QuoteIndex - ACT2_QUOTES.length]
            : null;

    const act2Complete = isAct2 && localScore >= ACT2_TUNING.interactionThreshold;
    const [act2ContinueVisible, setAct2ContinueVisible] = useState(false);

    useEffect(() => {
        if (!act2Complete) {
            setAct2ContinueVisible(false);
            return;
        }
        const id = setTimeout(() => setAct2ContinueVisible(true), 2600);
        return () => clearTimeout(id);
    }, [act2Complete]);

    // ─── Act 3 — the golden ocean, one quote per ripple ─────────────
    const isAct3 = currentAct === 'ACT_3_ACCEPTANCE';
    const act3QuoteIndex = localScore - 1;
    const act3Quote =
        isAct3 && act3QuoteIndex >= 0 && act3QuoteIndex < ACT3_QUOTES.length ? ACT3_QUOTES[act3QuoteIndex] : null;

    const act3Complete = isAct3 && localScore >= ACT3_TUNING.interactionThreshold;
    const [act3ContinueVisible, setAct3ContinueVisible] = useState(false);

    useEffect(() => {
        if (!act3Complete) {
            setAct3ContinueVisible(false);
            return;
        }
        const id = setTimeout(() => setAct3ContinueVisible(true), ACT3_TUNING.continuePromptDelay);
        return () => clearTimeout(id);
    }, [act3Complete]);

    // ─── Ending — thank-you text, then Restart / Leave ──────────────
    const isEnding = currentAct === 'ENDING';
    const [endingButtonsVisible, setEndingButtonsVisible] = useState(false);
    const [hasLeft, setHasLeft] = useState(false);

    useEffect(() => {
        if (!isEnding) {
            setEndingButtonsVisible(false);
            setHasLeft(false);
            return;
        }
        const id = setTimeout(() => setEndingButtonsVisible(true), ENDING_TUNING.textHoldBeforeButtons);
        return () => clearTimeout(id);
    }, [isEnding]);

    const handleLeave = () => {
        // window.close() only succeeds for tabs opened via script — most
        // browsers block it otherwise. The fallback keeps the promise: the
        // UI itself goes dark and stays that way regardless of what the
        // browser allows.
        window.close();
        setHasLeft(true);
    };

    if (isEnding && hasLeft) {
        return <div className="absolute inset-0 z-10 bg-black" />;
    }

    return (
        <div className="absolute inset-0 pointer-events-none z-10 flex flex-col items-center justify-center">

            {/* Landing UI */}
            {currentAct === 'LANDING' && (
                <div className="flex flex-col items-center justify-center gap-8 pointer-events-auto">
                    <p className="text-white/60 tracking-widest uppercase text-sm font-light select-none">
                        You've been here before.
                    </p>
                    <button
                        onClick={handleBegin}
                        className="text-white/40 hover:text-white transition-colors duration-700 uppercase tracking-[0.2em] text-xs border border-white/10 hover:border-white/40 px-8 py-3 rounded-full cursor-pointer"
                    >
                        Begin
                    </button>
                </div>
            )}

            {/* Act 1 — quote reveal, one per click, anchored to the bottom */}
            {hasQuote && (
                <div className="absolute bottom-24 left-0 right-0 flex justify-center pointer-events-none">
                    <QuoteReveal key={quoteIndex} text={ACT1_QUOTES[quoteIndex]} />
                </div>
            )}

            {/* Act 2 — quote reveal, one per beacon click, anchored to the bottom */}
            {act2StandardQuote && (
                <div className="absolute bottom-24 left-0 right-0 flex justify-center pointer-events-none">
                    <QuoteReveal key={act2QuoteIndex} text={act2StandardQuote} />
                </div>
            )}

            {/* Act 2 — climax quotes, subtle bottom-anchored with chromatic jitter */}
            {act2ClimaxQuote && <ClimaxText key={act2QuoteIndex} text={act2ClimaxQuote} />}

            {/* Act 2 — continue prompt, held for a moment after "WAKE UP." */}
            {act2ContinueVisible && (
                <ContinuePrompt label="You can leave now." onContinue={nextAct} />
            )}

            {/* Act 3 — quote reveal, one per ripple, anchored higher up */}
            {act3Quote && (
                <div className="absolute top-[20%] left-0 right-0 flex justify-center pointer-events-none">
                    <QuoteReveal key={act3QuoteIndex} text={act3Quote} />
                </div>
            )}

            {/* Act 3 — continue prompt, held for a moment after the final ripple */}
            {act3ContinueVisible && (
                <ContinuePrompt label="" onContinue={nextAct} className="top-[40%]" />
            )}

            {/* Ending — breathing thank-you, then Restart / Leave */}
            {isEnding && (
                <div className="flex flex-col items-center justify-center gap-12 pointer-events-auto">
                    <BreathingText text="Thank you for staying." />
                    <div
                        className={`flex items-center gap-10 transition-opacity duration-[1800ms] ease-out ${endingButtonsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
                            }`}
                    >
                        <button
                            onClick={resetExperience}
                            className="text-white/40 hover:text-white transition-colors duration-700 uppercase tracking-[0.2em] text-xs border border-white/10 hover:border-white/40 px-8 py-3 rounded-full cursor-pointer"
                        >
                            Restart
                        </button>
                        <button
                            onClick={handleLeave}
                            className="text-white/40 hover:text-white transition-colors duration-700 uppercase tracking-[0.2em] text-xs border border-white/10 hover:border-white/40 px-8 py-3 rounded-full cursor-pointer"
                        >
                            Leave
                        </button>
                    </div>
                </div>
            )}

            {/* Audio Toggle (Visible in all acts except Landing and Ending) */}
            {!isEnding && (
                <div className="absolute bottom-8 right-8 pointer-events-auto">
                    <button
                        onClick={toggleMute}
                        className="text-white/30 hover:text-white/80 transition-colors text-xs uppercase tracking-widest cursor-pointer"
                    >
                        {isAudioMuted ? 'Audio: Off' : 'Audio: On'}
                    </button>
                </div>
            )}
        </div>
    );
}