// Members read with brackets. Any member of log and util counts, a computed one too.
define([], () => ({
	write: (level, value) => log[level]('value', util['isArray'](value)),
	hash: () => crypto?.['createHash']({}),
}));
