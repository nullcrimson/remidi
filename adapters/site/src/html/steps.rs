//! The steps a page lists, in order, and where each stands.

use crate::words::ConverterStep;

/// Where a step stands: finished, the one to do now, or one that waits for an earlier step.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum StepState {
    Done,
    Current,
    Later,
}

impl StepState {
    /// The name the stylesheet dresses its badge by, the converter's own.
    pub fn key(self) -> &'static str {
        match self {
            Self::Done => "done",
            Self::Current => "current",
            Self::Later => "later",
        }
    }

    pub fn is_done(self) -> bool {
        self == Self::Done
    }
}

/// The steps of a page as it lists them.
pub type Steps<S> = [(S, StepState); 3];

/// The converter's steps as the guide lists them, before any is done.
pub const GUIDE_STEPS: Steps<ConverterStep> = [
    (ConverterStep::File, StepState::Current),
    (ConverterStep::Engines, StepState::Later),
    (ConverterStep::Convert, StepState::Later),
];

/// The converter's steps as a pair page lists them: its link picks the engines.
pub const PAIR_STEPS: Steps<ConverterStep> = [
    (ConverterStep::File, StepState::Current),
    (ConverterStep::Engines, StepState::Done),
    (ConverterStep::Convert, StepState::Later),
];

/// A step of the drum maps page.
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum DrumMapStep {
    PickDaw,
    Load,
    Download,
}

/// The drum maps page's steps as it lists them.
pub const DRUM_MAP_STEPS: Steps<DrumMapStep> = [
    (DrumMapStep::PickDaw, StepState::Current),
    (DrumMapStep::Load, StepState::Later),
    (DrumMapStep::Download, StepState::Later),
];

#[cfg(test)]
mod tests {
    use std::collections::BTreeMap;

    use super::*;

    /// The app's `stepState.test.ts` reads the same file, so its steps cannot move away from
    /// the ones the pages show.
    #[test]
    fn the_pages_list_the_recorded_steps() {
        let recorded: BTreeMap<String, Vec<(String, String)>> =
            serde_json::from_str(include_str!("../../tests/golden/step-states.json")).unwrap();
        let shown = |steps: Steps<ConverterStep>| {
            steps
                .map(|(step, state)| (format!("{step:?}").to_lowercase(), state.key().to_owned()))
                .to_vec()
        };
        assert_eq!(recorded["guide"], shown(GUIDE_STEPS));
        assert_eq!(recorded["pair"], shown(PAIR_STEPS));
    }
}
