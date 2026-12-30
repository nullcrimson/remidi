use std::fmt;

use super::{
    key::stroke_key, Canon, CymArtic, CymSlot, HandDrum, HatOpen, HatZone, PercKind, RideArtic,
    Slot, SnareArtic, TomArtic,
};

/// A kind of drum a stand-in may be, with cymbals told apart by type.
#[derive(Copy, Clone, PartialEq, Eq, Debug)]
pub enum DrumKind {
    Kick,
    Snare,
    Tom,
    Hat,
    Aux,
    Ride,
    Perc,
    Hand,
    Crash,
    China,
    Splash,
    Stack,
    Bell,
}

impl From<Canon> for DrumKind {
    fn from(c: Canon) -> Self {
        match c.0 {
            Slot::Kick(_) => Self::Kick,
            Slot::Snare(..) => Self::Snare,
            Slot::Tom(..) => Self::Tom,
            Slot::Hat(..) => Self::Hat,
            Slot::Aux(..) => Self::Aux,
            Slot::Ride(..) => Self::Ride,
            Slot::Perc(_) => Self::Perc,
            Slot::Hand(_) => Self::Hand,
            Slot::Cymbal(CymSlot::Crash(_), _) => Self::Crash,
            Slot::Cymbal(CymSlot::China(_), _) => Self::China,
            Slot::Cymbal(CymSlot::Splash(_), _) => Self::Splash,
            Slot::Cymbal(CymSlot::Stack(_), _) => Self::Stack,
            Slot::Cymbal(CymSlot::Bell(_), _) => Self::Bell,
        }
    }
}

impl fmt::Display for DrumKind {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{self:?}")
    }
}

/// Why a drum may go silent on a kit without it.
#[derive(Copy, Clone, Debug)]
pub enum DropReason {
    RimOrSidestick,
    TomRim,
    PedalHat,
    Percussion,
    OpenHandDrum,
}

impl fmt::Display for DropReason {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(match self {
            Self::RimOrSidestick => "a rim or sidestick stands in only for the other",
            Self::TomRim => "a tom rim has no stand-in",
            Self::PedalHat => "a pedal hat stands in only for a pedal splash",
            Self::Percussion => "percussion has no stand-in",
            Self::OpenHandDrum => "an open hand drum has no stand-in",
        })
    }
}

/// When a drum must play: on any kit that plays one of the anchors, or never required.
#[derive(Clone, Debug)]
pub enum Anchor {
    Any(Vec<Canon>),
    MayDrop(DropReason),
}

/// The rules for one drum.
pub struct Rules {
    /// The strokes of the same drum that stand in for it, in order.
    pub own_strokes: Vec<Canon>,
    /// The other kinds of drum a stand-in may be, most preferred first.
    pub lands_on: Vec<DrumKind>,
    /// When it must play.
    pub anchor: Anchor,
}

pub fn rules(c: Canon) -> Rules {
    Rules {
        own_strokes: own_strokes(c),
        lands_on: lands_on(c),
        anchor: anchor(c),
    }
}

/// The strokes of the same drum the chain of `c` starts with: the snapshot holds them.
fn own_strokes(c: Canon) -> Vec<Canon> {
    let chain = c.fallback_chain().iter().copied();
    chain.take_while(|&o| c.same_drum(o)).collect()
}

fn cymbal_kind(s: CymSlot) -> DrumKind {
    DrumKind::from(Canon(Slot::Cymbal(s, CymArtic::Hit)))
}

fn lands_on(c: Canon) -> Vec<DrumKind> {
    use DrumKind::{China, Crash, Hat, Ride, Snare, Stack, Tom};
    match c.0 {
        Slot::Kick(_) | Slot::Hat(..) | Slot::Perc(_) | Slot::Hand(_) => Vec::new(),
        Slot::Snare(..) => vec![Snare],
        Slot::Tom(..) => vec![Tom],
        Slot::Aux(..) => vec![Hat],
        Slot::Ride(..) => vec![Ride, Crash],
        Slot::Cymbal(s, a) => {
            let own = cymbal_kind(s);
            let (mut kinds, bell_cymbal) = match s {
                CymSlot::Crash(_) => (vec![Crash], false),
                CymSlot::China(_) => (vec![own, Stack, Crash], false),
                CymSlot::Stack(_) => (vec![own, China, Crash], false),
                CymSlot::Splash(_) => (vec![own, Crash], false),
                CymSlot::Bell(_) => (vec![own], true),
            };
            if bell_cymbal || a.is_bell() {
                kinds.push(Ride);
            }
            kinds
        }
    }
}

fn all_where(keep: impl Fn(Slot) -> bool) -> Vec<Canon> {
    Canon::all().iter().copied().filter(|c| keep(c.0)).collect()
}

fn crash_hits() -> Vec<Canon> {
    all_where(|s| matches!(s, Slot::Cymbal(CymSlot::Crash(_), CymArtic::Hit)))
}

fn crash_bells() -> Vec<Canon> {
    all_where(|s| matches!(s, Slot::Cymbal(CymSlot::Crash(_), a) if a.is_bell()))
}

fn ride_bells() -> Vec<Canon> {
    all_where(|s| matches!(s, Slot::Ride(_, a) if a.is_bell()))
}

fn ride_bows() -> Vec<Canon> {
    all_where(|s| matches!(s, Slot::Ride(_, RideArtic::Bow | RideArtic::BowTip)))
}

/// Ride bells, then ride bows: where a bell plays when its own drum is missing.
fn bells_or_bows() -> Vec<Canon> {
    ride_bells().into_iter().chain(ride_bows()).collect()
}

/// The anchor of the hi-hat stroke `c` open as `o`, each of its landings played as the canons `on` names.
fn hat_anchor<I: IntoIterator<Item = Canon>>(
    c: Canon,
    o: HatOpen,
    on: impl Fn(Canon) -> I,
) -> Anchor {
    if o == HatOpen::Pedal {
        return Anchor::MayDrop(DropReason::PedalHat);
    }
    let landings = std::iter::once(c).chain(own_strokes(c));
    Anchor::Any(landings.flat_map(on).collect())
}

fn anchor(c: Canon) -> Anchor {
    let any = Anchor::Any;
    match c.0 {
        Slot::Kick(_) => any(all_where(|s| matches!(s, Slot::Kick(_)))),
        Slot::Snare(_, a) => match a {
            SnareArtic::Rim | SnareArtic::Sidestick => Anchor::MayDrop(DropReason::RimOrSidestick),
            SnareArtic::Hit
            | SnareArtic::Ghost
            | SnareArtic::Rimshot
            | SnareArtic::Flam
            | SnareArtic::Ruff
            | SnareArtic::Off
            | SnareArtic::Side => any(all_where(|s| matches!(s, Slot::Snare(_, SnareArtic::Hit)))),
        },
        Slot::Tom(_, a) => match a {
            TomArtic::Rim => Anchor::MayDrop(DropReason::TomRim),
            TomArtic::Hit | TomArtic::Rimshot => {
                any(all_where(|s| matches!(s, Slot::Tom(_, TomArtic::Hit))))
            }
        },
        Slot::Hat(o, _) => hat_anchor(c, o, |c| [c]),
        Slot::Aux(_, o, _) => hat_anchor(c, o, |c| {
            let main = match c.0 {
                Slot::Aux(_, o, z) => Canon(Slot::Hat(o, z)),
                _ => c,
            };
            [c, main]
        }),
        Slot::Cymbal(s, a) => match s {
            CymSlot::Bell(_) => any(bells_or_bows()),
            CymSlot::Crash(_) | CymSlot::China(_) | CymSlot::Splash(_) | CymSlot::Stack(_) => {
                if a.is_bell() {
                    any(bells_or_bows())
                } else {
                    any(crash_hits())
                }
            }
        },
        Slot::Ride(_, a) => match a {
            RideArtic::Bow | RideArtic::BowTip | RideArtic::Mute => any(ride_bows()
                .into_iter()
                .chain(ride_bells())
                .chain(crash_hits())
                .collect()),
            RideArtic::Bell | RideArtic::BellTip => any(bells_or_bows()
                .into_iter()
                .chain(crash_bells())
                .chain(crash_hits())
                .collect()),
            RideArtic::Edge => {
                let mut anchors = ride_bows();
                anchors.extend(ride_bells());
                anchors.extend(all_where(|s| matches!(s, Slot::Ride(_, RideArtic::Edge))));
                anchors.extend(crash_hits());
                any(anchors)
            }
        },
        Slot::Perc(_) => Anchor::MayDrop(DropReason::Percussion),
        Slot::Hand(_) => match own_strokes(c) {
            open if open.is_empty() => Anchor::MayDrop(DropReason::OpenHandDrum),
            open => any(open),
        },
    }
}

/// What a stroke does, whichever drum plays it: two drums with the same stroke can stand in
/// for each other where their kinds allow it. A ride stroke also stands in on the crash
/// strokes [`crash_strokes_for_ride`] names.
#[derive(Copy, Clone, PartialEq, Eq, Debug)]
pub(super) enum Stroke {
    Kick,
    Snare(SnareArtic),
    Tom(TomArtic),
    Hat(HatOpen, HatZone),
    Cymbal(CymArtic),
    Bell,
    BellTip,
    Ride(RideArtic),
    Perc(PercKind),
    Hand(HandDrum),
}

impl fmt::Display for Stroke {
    /// The stroke in the words its canon keys spell it with.
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&stroke_key(*self))
    }
}

fn cymbal_stroke(s: CymSlot, a: CymArtic) -> Stroke {
    let bell_cymbal = match s {
        CymSlot::Bell(_) => true,
        CymSlot::Crash(_) | CymSlot::China(_) | CymSlot::Splash(_) | CymSlot::Stack(_) => false,
    };
    match a {
        CymArtic::Bell => Stroke::Bell,
        CymArtic::BellTip => Stroke::BellTip,
        CymArtic::Hit if bell_cymbal => Stroke::Bell,
        CymArtic::Hit | CymArtic::Edge | CymArtic::Bow | CymArtic::BowTip | CymArtic::Mute => {
            Stroke::Cymbal(a)
        }
    }
}

fn stroke(c: Canon) -> Stroke {
    match c.0 {
        Slot::Kick(_) => Stroke::Kick,
        Slot::Snare(_, a) => Stroke::Snare(a),
        Slot::Tom(_, a) => Stroke::Tom(a),
        Slot::Hat(o, z) | Slot::Aux(_, o, z) => Stroke::Hat(o, z),
        Slot::Cymbal(s, a) => cymbal_stroke(s, a),
        Slot::Ride(_, RideArtic::Bell) => Stroke::Bell,
        Slot::Ride(_, RideArtic::BellTip) => Stroke::BellTip,
        Slot::Ride(
            _,
            a @ (RideArtic::Bow | RideArtic::BowTip | RideArtic::Mute | RideArtic::Edge),
        ) => Stroke::Ride(a),
        Slot::Perc(p) => Stroke::Perc(p),
        Slot::Hand(d) => Stroke::Hand(d),
    }
}

/// The strokes of a crash a ride stroke stands in on: the same stroke with the strokes that
/// stand in for it on a cymbal, an edge as a hit, and a bell then also a hit.
fn crash_strokes_for_ride(a: RideArtic) -> Vec<CymArtic> {
    let with_own = |stroke: CymArtic| {
        let crash = Canon(Slot::Cymbal(CymSlot::Crash(super::Idx::FIRST), stroke));
        std::iter::once(crash)
            .chain(own_strokes(crash))
            .filter_map(|c| Some(c.cymbal()?.1))
    };
    match a {
        RideArtic::Bow => with_own(CymArtic::Bow).collect(),
        RideArtic::BowTip => with_own(CymArtic::BowTip).collect(),
        RideArtic::Mute => with_own(CymArtic::Mute).collect(),
        RideArtic::Edge => with_own(CymArtic::Hit).collect(),
        RideArtic::Bell => with_own(CymArtic::Bell)
            .chain(with_own(CymArtic::Hit))
            .collect(),
        RideArtic::BellTip => with_own(CymArtic::BellTip)
            .chain(with_own(CymArtic::Hit))
            .collect(),
    }
}

fn stands_in_on_a_crash(c: Canon, d: Canon) -> bool {
    if let (Slot::Ride(_, ride), Slot::Cymbal(CymSlot::Crash(_), crash)) = (c.0, d.0) {
        crash_strokes_for_ride(ride).contains(&crash)
    } else {
        false
    }
}

/// Whether `d` plays the same stroke as `c`, or a crash stroke a ride stroke stands in on, on a
/// drum `c`'s rules let it stand in on, and how preferred that kind is (0 is the most preferred).
pub fn stand_in_rank(c: Canon, d: Canon) -> Option<usize> {
    kind_rank(c, d).filter(|_| stroke(c) == stroke(d) || stands_in_on_a_crash(c, d))
}

/// How preferred the kind of `landed` is as a stand-in for `c` by `c`'s rules (0 is the most
/// preferred), whatever its stroke; `None` when the rules do not let it stand in.
pub fn kind_rank(c: Canon, landed: Canon) -> Option<usize> {
    let kind = DrumKind::from(landed);
    rules(c).lands_on.iter().position(|&k| k == kind)
}

fn keys(cs: &[Canon]) -> String {
    cs.iter()
        .map(Canon::to_string)
        .collect::<Vec<_>>()
        .join(" ")
}

/// One line per canon with its rules, the golden snapshot's text.
pub fn snapshot() -> String {
    Canon::all()
        .iter()
        .map(|&c| {
            let r = rules(c);
            let lands: Vec<String> = r.lands_on.iter().map(DrumKind::to_string).collect();
            let anchor = match &r.anchor {
                Anchor::Any(cs) => format!("plays when the kit has any of: {}", keys(cs)),
                Anchor::MayDrop(why) => format!("may drop: {why}"),
            };
            format!(
                "{c} | stroke: {} | own: {} | lands on: {} | {anchor}\n",
                stroke(c),
                keys(&r.own_strokes),
                lands.join(" ")
            )
        })
        .collect()
}
