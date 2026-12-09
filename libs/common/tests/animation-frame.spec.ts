import {TestBed} from '@angular/core/testing';
import {WA_ANIMATION_FRAME, WA_WINDOW} from '@ng-web-apis/common';
import {first, type Observable, take} from 'rxjs';

window.onbeforeunload = jasmine.createSpy();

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

    it('stops requesting frames when the subscription ends inside a frame', () => {
        const callbacks: FrameRequestCallback[] = [];
        const requestAnimationFrame = jasmine
            .createSpy('requestAnimationFrame')
            .and.callFake((callback: FrameRequestCallback) => {
                callbacks.push(callback);

                return callbacks.length;
            });

        const cancelAnimationFrame = jasmine.createSpy('cancelAnimationFrame');

        TestBed.configureTestingModule({
            providers: [
                {
                    provide: WA_WINDOW,
                    useValue: {cancelAnimationFrame, requestAnimationFrame},
                },
            ],
        });

        TestBed.inject(WA_ANIMATION_FRAME).pipe(take(1)).subscribe();

        expect(requestAnimationFrame).toHaveBeenCalledTimes(1);

        callbacks.at(0)?.(0);

        expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
    });
});
