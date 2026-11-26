export const computeLogStats = (logs = []) => {
  let success = 0;
  let error = 0;
  let warning = 0;
  let info = 0;

  logs.forEach((item) => {
    if (item.level === 'SUCCESS') success++;
    else if (item.level === 'ERROR') error++;
    else if (item.level === 'WARNING') warning++;
    else if (item.level === 'INFO') info++;
  });

  return { success, error, warning, info };
};

export const getLogLevelBadge = (level) => {
  switch (level) {
    case 'SUCCESS':
      return {
        badge: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
        border: 'border-l-emerald-500',
        bgHighlight: 'bg-emerald-500/[0.03]',
        dot: 'bg-emerald-400'
      };
    case 'ERROR':
      return {
        badge: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
        border: 'border-l-rose-500',
        bgHighlight: 'bg-rose-500/[0.03]',
        dot: 'bg-rose-400'
      };
    case 'WARNING':
      return {
        badge: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
        border: 'border-l-amber-500',
        bgHighlight: 'bg-amber-500/[0.03]',
        dot: 'bg-amber-400'
      };
    default:
      return {
        badge: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
        border: 'border-l-cyan-500',
        bgHighlight: 'bg-cyan-500/[0.03]',
        dot: 'bg-cyan-400'
      };
  }
};

