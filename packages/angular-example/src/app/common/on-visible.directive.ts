import { Directive, ElementRef, EventEmitter, OnDestroy, OnInit, Output } from '@angular/core';

@Directive({
  selector: '[appOnVisible]',
  standalone: false,
})
export class OnVisibleDirective implements OnInit, OnDestroy {
  @Output() appOnVisible = new EventEmitter<void>();

  constructor(elementRef: ElementRef<HTMLElement>) {
    this.#elementRef = elementRef;
  }

  ngOnInit() {
    this.#observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        this.#observer?.disconnect();
        this.appOnVisible.emit();
      },
      { rootMargin: '200px' },
    );
    this.#observer.observe(this.#elementRef.nativeElement);
  }

  ngOnDestroy() {
    this.#observer?.disconnect();
  }

  #elementRef: ElementRef<HTMLElement>;
  #observer?: IntersectionObserver;
}
