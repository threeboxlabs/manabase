import { defineConfig } from 'cf/config';

// Static assets only: `pnpm build && cf deploy ./build`.
export default defineConfig({
	accountId: '5d4686ac2f240572519af665b6dd340b',
	worker: {
		name: 'manabase',
		compatibilityDate: '2026-12-01',
		domains: ['manabase.3box.win'],
		assets: { htmlHandling: 'auto-trailing-slash' }
	}
});
