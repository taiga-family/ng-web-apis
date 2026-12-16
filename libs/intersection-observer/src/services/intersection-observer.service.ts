import {ElementRef, inject, Injectable} from '@angular/core';
import {Observable} from 'rxjs';

import {SafeObserver} from '../classes/safe-observer';
import {WA_INTERSECTION_ROOT} from '../tokens/intersection-root';
import {WA_INTERSECTION_ROOT_MARGIN} from '../tokens/intersection-root-margin';
import {WA_INTERSECTION_THRESHOLD} from '../tokens/intersection-threshold';

@Injectable()
export class WaIntersectionObserverService extends Observable<
    IntersectionObserverEntry[]
> {
    private readonly el: Element = inject(ElementRef).nativeElement;
    private readonly init: IntersectionObserverInit = {
        root: inject(WA_INTERSECTION_ROOT, {optional: true})?.nativeElement,
        rootMargin: inject(WA_INTERSECTION_ROOT_MARGIN),
        threshold: inject(WA_INTERSECTION_THRESHOLD),
    };

    constructor() {
        super((subscriber) => {
            const observer = new SafeObserver((e) => subscriber.next(e), this.init);

            observer.observe(this.el);

            return () => observer.disconnect();
        });
    }
}
