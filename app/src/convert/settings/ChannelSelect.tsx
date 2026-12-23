import { useT } from '../../locale/localeContext';
import { CHANNELS, channelHint } from '../../setup/channel';
import type { ChannelScope } from '../../engine/midiremap';
import type { FocusRef } from '../../ui/useFocusIntent';
import { ChipSelect } from '../../ui/ChipSelect';
import { SettingRow } from './SettingRow';

export function ChannelSelect({
  ref,
  value,
  onChange,
}: {
  ref?: FocusRef;
  value: ChannelScope;
  onChange: (channel: ChannelScope) => void;
}) {
  const t = useT();
  return (
    <SettingRow
      label={t({ id: 'channel-label' })}
      tipTitle={t({ id: 'channel-tip-title' })}
      tip={t({ id: 'channel-tip' })}
      hint={t(channelHint(value))}
    >
      {(ids) => (
        <ChipSelect
          ref={ref}
          {...ids}
          options={CHANNELS.map((c) => ({ value: c.value, label: t(c.label) }))}
          value={value}
          onChange={onChange}
        />
      )}
    </SettingRow>
  );
}
