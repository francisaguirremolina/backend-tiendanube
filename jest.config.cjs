module.exports = {
	testEnvironment: 'node',
	testEnvironmentOptions: {
		NODE_ENV: 'test'
	},
	restoreMocks: true,
	coveragePathIgnorePatterns: ['node_modules', 'dist/config', 'dist/app.js'],
	coverageReporters: ['text', 'lcov', 'clover', 'html'],
	globals: {
		__dirname,
		'ts-jest': {
			diagnostics: false
		}
	},
	moduleNameMapper: {
		'^axios$': require.resolve('axios'),
		'^@/(.*)$': '<rootDir>/src/$1'
	},
	transform: { '\\.ts$': ['ts-jest'] }
};
