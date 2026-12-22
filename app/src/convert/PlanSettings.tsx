import type { Editor } from '../editor/useEditor';
import type { FocusRef } from '../ui/useFocusIntent';
import type { Remapper } from './useRemapper';
import type { EditFilter } from '../editor/editFilter';
import { channelKind } from '../setup/channel';
import { missingHint, swapList } from '../setup/missing';
import { useT } from '../locale/localeContext';
import { track } from '../stats/stats';
import { ChannelSelect } from './settings/ChannelSelect';
import { MissingDrumsSetting } from './settings/MissingDrumsSetting';
import { OctaveToggle } from './settings/OctaveToggle';
import { SettingsFold } from './settings/SettingsFold';
import { UnrecognizedSetting } from './settings/UnrecognizedSetting';

/** The octave convention, drum channel, missing-drums and unrecognized-notes settings, folded under the line that names their values. */
export function PlanSettings({
  remapper,
  editor,
  open,
  onToggle,
  channelRef,
  onOpenEditor,
}: {
  remapper: Remapper;
  editor: Editor;
  open: boolean;
  onToggle: (open: boolean) => void;
  channelRef: FocusRef;
  onOpenEditor: (from: 'missing', show: EditFilter) => void;
}) {
  const t = useT();
  return (
    <SettingsFold
      open={open}
      onToggle={onToggle}
      oct={remapper.oct}
      channel={remapper.channel}
      missing={remapper.missing}
      unrecognized={remapper.unrecognized}
    >
      <div className="
        grid grid-cols-1 gap-5.5
        sm:grid-cols-2
      "
      >
        <OctaveToggle
          value={remapper.oct}
          onChange={(value) => {
            track('setting-changed', { setting: 'octave', value });
            remapper.setOct(value);
          }}
        />
        <ChannelSelect
          ref={channelRef}
          value={remapper.channel}
          onChange={(value) => {
            track('setting-changed', { setting: 'channel', value: channelKind(value) });
            remapper.setChannel(value);
          }}
        />
        <MissingDrumsSetting
          value={remapper.missing}
          hint={t(missingHint(remapper.missing, editor.rows))}
          swaps={swapList(editor.rows, editor.targetDrums, remapper.oct)}
          onOpenEditor={() => onOpenEditor('missing', 'issues')}
          onChange={(value) => {
            track('setting-changed', { setting: 'missing', value });
            remapper.setMissing(value);
          }}
        />
        <UnrecognizedSetting
          value={remapper.unrecognized}
          onChange={(value) => {
            track('setting-changed', { setting: 'unrecognized', value });
            remapper.setUnrecognized(value);
          }}
        />
      </div>
    </SettingsFold>
  );
}
