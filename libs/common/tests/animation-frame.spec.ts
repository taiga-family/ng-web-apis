import {TestBed} from '@angular/core/testing';
import {WA_ANIMATION_FRAME, WA_WINDOW} from '@ng-web-apis/common';
import {first, type Observable, take} from 'rxjs';

window.onbeforeunload = jasmine.createSpy();

function mockWindow(): {
    callbacks: Map<number, FrameRequestCallback>;
    frame(timestamp: DOMHighResTimeStamp): void;
    raf: jasmine.Spy;
    caf: jasmine.Spy;
} {
    let nextId = 0;
    const callbacks = new Map<number, FrameRequestCallback>();
    const raf = jasmine
        .createSpy('requestAnimationFrame')
        .and.callFake((callback: FrameRequestCallback) => {
            const id = ++nextId;

            callbacks.set(id, callback);

            return id;
        });

    const caf = jasmine.createSpy('cancelAnimationFrame').and.callFake((id: number) => {
        callbacks.delete(id);
    });

    return {
        callbacks,
        frame: (timestamp: DOMHighResTimeStamp) => {
            const pending = Array.from(callbacks.entries());

            callbacks.clear();
            pending.forEach(([, callback]) => callback(timestamp));
        },
        raf,
        caf,
    };
}

describe('WA_ANIMATION_FRAME', () => {
    it('passes DOMHighResTimeStamp to the subscriber', (done) => {
        TestBed.configureTestingModule({});

        const animationFrame$: Observable<DOMHighResTimeStamp> =
            TestBed.inject(WA_ANIMATION_FRAME);

        animationFrame$.pipe(first()).subscribe((timestamp) => {
            expect(typeof timestamp).toBe('number');

            done();
        });
    });

    it('stops requesting frames when `first()` completes inside a frame', () => {
        const win = mockWindow();

        TestBed.configureTestingModule({
            providers: [{provide: WA_WINDOW, useValue: win}],
        });

        const animationFrame$: Observable<DOMHighResTimeStamp> =
            TestBed.inject(WA_ANIMATION_FRAME);

        const timestamps: DOMHighResTimeStamp[] = [];

        animationFrame$.pipe(first()).subscribe((timestamp) => {
            timestamps.push(timestamp);
        });

        expect(win.raf).toHaveBeenCalledTimes(1);

        win.frame(1);

        expect(timestamps).toEqual([1]);
        expect(win.raf).toHaveBeenCalledTimes(1);
        expect(win.callbacks.size).toBe(0);
    });

    it('stops requesting frames when `take(2)` completes inside a frame', () => {
        const win = mockWindow();

        TestBed.configureTestingModule({
            providers: [{provide: WA_WINDOW, useValue: win}],
        });

        const animationFrame$: Observable<DOMHighResTimeStamp> =
            TestBed.inject(WA_ANIMATION_FRAME);

        const timestamps: DOMHighResTimeStamp[] = [];

        animationFrame$.pipe(take(2)).subscribe((timestamp) => {
            timestamps.push(timestamp);
        });

        win.frame(1);
        win.frame(2);

        expect(timestamps).toEqual([1, 2]);
        expect(win.raf).toHaveBeenCalledTimes(2);
        expect(win.callbacks.size).toBe(0);
    });

    it('keeps requesting frames while a subscriber stays active and cancels on unsubscribe', () => {
        const win = mockWindow();

        TestBed.configureTestingModule({
            providers: [{provide: WA_WINDOW, useValue: win}],
        });

        const animationFrame$: Observable<DOMHighResTimeStamp> =
            TestBed.inject(WA_ANIMATION_FRAME);

        const timestamps: DOMHighResTimeStamp[] = [];
        const subscription = animationFrame$.subscribe((timestamp) => {
            timestamps.push(timestamp);
        });

        win.frame(1);
        win.frame(2);
        subscription.unsubscribe();
        win.frame(3);

        expect(timestamps).toEqual([1, 2]);
        expect(win.callbacks.size).toBe(0);
    });
});
