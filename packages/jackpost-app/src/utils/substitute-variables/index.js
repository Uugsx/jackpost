const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const enabledVariables = (environment) =>
  (environment?.variables || []).filter((variable) => variable.enabled !== false && variable.name);

/** Заменяет значения тегов, совпадающих по имени с переменной, на {{имя}}. Комментарии и CDATA не трогает. */
export const substituteInXml = (xml, names) => {
  let count = 0;
  const parts = xml.split(/(<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>)/);
  const result = parts.map((part, index) => {
    if (index % 2) return part;

    return names.reduce((text, name) => {
      const tag = new RegExp(`(<((?:[\\w.-]+:)?${escapeRegExp(name)})(?:\\s[^<>]*)?(?<!/)>)([^<]+)(</\\2\\s*>)`, 'g');
      return text.replace(tag, (match, open, tagName, value, close) => {
        if (!value.trim() || value.includes('{{')) return match;
        count++;
        return `${open}{{${name}}}${close}`;
      });
    }, part);
  });

  return { xml: result.join(''), count };
};

/** Заменяет хост в URL на {{имя}}, если он равен значению переменной активного набора в любом окружении. */
export const substituteInUrl = (url, names, environments) => {
  const match = /^([a-z][a-z0-9+.-]*:\/\/)([^/?#]+)(.*)$/i.exec(url || '');
  if (!match || match[2].includes('{{')) return { url, count: 0 };

  const [, scheme, host, rest] = match;
  const name = names.find((candidate) =>
    environments.some((environment) =>
      enabledVariables(environment).some((variable) => variable.name === candidate && variable.value === host)
    )
  );

  return name ? { url: `${scheme}{{${name}}}${rest}`, count: 1 } : { url, count: 0 };
};

export const getVariableNames = (activeEnvironments) => [
  ...new Set(activeEnvironments.flatMap((environment) => enabledVariables(environment).map((variable) => variable.name)))
];
