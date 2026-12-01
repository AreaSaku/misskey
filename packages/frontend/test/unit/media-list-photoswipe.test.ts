/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/vue';
import PhotoSwipe from 'photoswipe';
import { file } from '../../.storybook/fakes.js';
import { preferState } from '../setup.unit.js';
import MkMediaList from '@/components/MkMediaList.vue';

vi.mock('@/os.js', () => ({ claimZIndex: () => 100 }));
vi.mock('@/components/MkMediaImage.vue', () => ({ default: { template: '<button>Image</button>' } }));
vi.mock('@/components/MkMediaVideo.vue', () => ({ default: { template: '<div />' } }));
vi.mock('@/components/MkMediaBanner.vue', () => ({ default: { template: '<div />' } }));

afterEach(() => {
	cleanup();
	delete preferState.animation;
	vi.restoreAllMocks();
});

test.each([false, true])('note gallery reads the animation preference (%s) when opened', async (animation) => {
	const init = vi.spyOn(PhotoSwipe.prototype, 'init');
	vi.spyOn(window.history, 'pushState').mockImplementation(() => {});
	preferState.animation = !animation;
	const image = { ...file(), url: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==', thumbnailUrl: null };
	const gallery = render(MkMediaList, { props: { mediaList: [image] } });

	preferState.animation = animation;
	await fireEvent.click(gallery.getByRole('button', { name: 'Image' }));
	await vi.waitFor(() => expect(init).toHaveBeenCalledOnce());

	const pswp = init.mock.contexts[0];
	if (!(pswp instanceof PhotoSwipe)) throw new Error('The gallery did not initialize PhotoSwipe');
	expect(pswp.currSlide?.data.src).toBe(image.url);
	expect(pswp.options.pinchToClose).toBe(true);
	if (animation) {
		expect(pswp.options.showHideAnimationType).not.toBe('none');
		expect(pswp.options.showAnimationDuration).toBe(100);
		expect(pswp.options.hideAnimationDuration).toBe(100);
		expect(pswp.options.zoomAnimationDuration).toBeGreaterThan(0);
	} else {
		expect(pswp.options.showHideAnimationType).toBe('none');
		expect(pswp.options.zoomAnimationDuration).toBe(0);
	}
	await vi.waitFor(() => expect(pswp.opener.isOpen).toBe(true));
	const closed = new Promise<void>(resolve => pswp.on('destroy', () => resolve()));
	pswp.close();
	await closed;
});
