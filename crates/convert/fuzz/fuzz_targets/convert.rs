#![no_main]

use std::sync::LazyLock;

use libfuzzer_sys::fuzz_target;
use midiremap_convert::convert;
use midiremap_kit::engine::Catalog;
use midiremap_convert::ChannelScope;
use midiremap_convert::Conversion;
use midiremap_kit::engine::EngineMap;
use midiremap_mapping::Mapping;
use midiremap_mapping::MissingDrums;
use midiremap_mapping::Overrides;
use midiremap_testkit::hits;
use midly::Smf;

static ENGINES: LazyLock<Vec<&EngineMap>> = LazyLock::new(|| Catalog::shared().engines().collect());

static SCOPES: LazyLock<Vec<ChannelScope>> = LazyLock::new(|| {
    let channels = (1..=16).map(|channel: u8| channel.to_string());
    ["auto", "all"]
        .map(str::to_owned)
        .into_iter()
        .chain(channels)
        .map(|text| text.parse().expect("a scope's text parses"))
        .collect()
});

fn engine(pick: u8) -> &'static EngineMap {
    ENGINES[usize::from(pick) % ENGINES.len()]
}

fn setting(byte: u8) -> (MissingDrums, ChannelScope) {
    let missing = if byte & 1 == 0 {
        MissingDrums::Nearest
    } else {
        MissingDrums::Drop
    };
    let scope = SCOPES[usize::from(byte >> 1) % SCOPES.len()];
    (missing, scope)
}

fuzz_target!(|data: &[u8]| {
    let [src, tgt, byte, midi @ ..] = data else {
        return;
    };
    let (missing, scope) = setting(*byte);
    let mapping = Mapping::new(engine(*src), engine(*tgt), &Overrides::default(), missing);
    let Ok(Conversion::Done(out)) = convert(midi, &mapping, scope) else {
        return;
    };
    Smf::parse(&out.bytes).expect("a converted file parses");
    assert_eq!(out.report.hits(), hits(midi));
});
