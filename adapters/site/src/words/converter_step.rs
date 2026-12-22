/// A step of the converter.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ConverterStep {
    File,
    Engines,
    Convert,
}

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

/// A step as a page lists it: the number its badge shows, from 1, and where it stands.
pub struct ShownStep<S> {
    pub step: S,
    pub number: usize,
    pub state: StepState,
}

/// Three steps as a page lists them, numbered in this order.
pub const fn listed<S: Copy>([a, b, c]: [(S, StepState); 3]) -> [ShownStep<S>; 3] {
    [
        ShownStep {
            step: a.0,
            number: 1,
            state: a.1,
        },
        ShownStep {
            step: b.0,
            number: 2,
            state: b.1,
        },
        ShownStep {
            step: c.0,
            number: 3,
            state: c.1,
        },
    ]
}

/// The converter's steps as the guide lists them, before any is done.
pub const GUIDE_STEPS: [ShownStep<ConverterStep>; 3] = listed([
    (ConverterStep::File, StepState::Current),
    (ConverterStep::Engines, StepState::Later),
    (ConverterStep::Convert, StepState::Later),
]);

/// The converter's steps as a pair page lists them: its link picks the engines.
pub const PAIR_STEPS: [ShownStep<ConverterStep>; 3] = listed([
    (ConverterStep::File, StepState::Current),
    (ConverterStep::Engines, StepState::Done),
    (ConverterStep::Convert, StepState::Later),
]);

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
        let shown = |steps: [ShownStep<ConverterStep>; 3]| {
            steps
                .map(|s| {
                    (
                        format!("{:?}", s.step).to_lowercase(),
                        s.state.key().to_owned(),
                    )
                })
                .to_vec()
        };
        assert_eq!(recorded["guide"], shown(GUIDE_STEPS));
        assert_eq!(recorded["pair"], shown(PAIR_STEPS));
    }
}
