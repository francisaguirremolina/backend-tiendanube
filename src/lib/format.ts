export const mergeSettings = (defaultSettings: any, intermediateSettings: any, overrideSettings: any) => ({
	...defaultSettings,
	...intermediateSettings,
	...overrideSettings
});
