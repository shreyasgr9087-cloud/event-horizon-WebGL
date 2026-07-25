import { create } from 'zustand';

export type Act = 'LANDING' | 'ACT_1_CURIOSITY' | 'ACT_2_UNCERTAINTY' | 'ACT_3_ACCEPTANCE' | 'ENDING';

interface AppState {
    // Navigation State
    currentAct: Act;
    setAct: (act: Act) => void;
    nextAct: () => void;

    // interactionScore is global and cumulative — it never resets. actStartScore
    // is snapshotted on every act transition so each act can read its own click
    // count as `interactionScore - actStartScore`, starting at 0 every time.
    actStartScore: number;

    // Experience State
    isAudioMuted: boolean;
    toggleAudio: () => void;
    interactionScore: number;
    incrementInteraction: () => void;

    // Returns the app to Landing with a clean slate. Audio mute preference
    // is intentionally preserved — it's a user setting, not experience state.
    resetExperience: () => void;

    // Performance State
    fps: number;
    setFps: (fps: number) => void;
    isLowPerformance: boolean;
}

const ACT_ORDER: Act[] = [
    'LANDING',
    'ACT_1_CURIOSITY',
    'ACT_2_UNCERTAINTY',
    'ACT_3_ACCEPTANCE',
    'ENDING',
];

export const useStore = create<AppState>((set, get) => ({
    currentAct: 'LANDING',
    setAct: (act) => set((state) => ({ currentAct: act, actStartScore: state.interactionScore })),
    nextAct: () => {
        const { currentAct, interactionScore } = get();
        const currentIndex = ACT_ORDER.indexOf(currentAct);
        if (currentIndex < ACT_ORDER.length - 1) {
            set({ currentAct: ACT_ORDER[currentIndex + 1], actStartScore: interactionScore });
        }
    },

    actStartScore: 0,

    isAudioMuted: false,
    toggleAudio: () => set((state) => ({ isAudioMuted: !state.isAudioMuted })),

    interactionScore: 0,
    incrementInteraction: () => set((state) => ({ interactionScore: state.interactionScore + 1 })),

    resetExperience: () =>
        set({
            currentAct: 'LANDING',
            interactionScore: 0,
            actStartScore: 0,
        }),

    fps: 60,
    setFps: (fps) => set({ fps, isLowPerformance: fps < 30 }),
    isLowPerformance: false,
}));