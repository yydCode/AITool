import Image from "next/image";

export interface AlternatingStoryItem {
  id: string;
  badge: string;
  title: string;
  description: string;
  image: {
    src: string;
    alt: string;
  };
}

interface AlternatingStorySectionProps {
  eyebrow: string;
  title: string;
  description: string;
  items: AlternatingStoryItem[];
}

/**
 * 图文交错段落组件。
 *
 * 设计目标：
 * 1. 复用统一的“图片 + 说明文字”叙事结构，让不同页面可以快速补齐内容段落，而不是重复写布局。
 * 2. 采用交错排布（左图右文 / 左文右图）提升阅读节奏，避免长页面连续纯文本造成疲劳。
 * 3. 全量使用主题令牌，确保浅色/深色模式下边框、背景、文字都保持稳定可读。
 */
export function AlternatingStorySection({
  eyebrow,
  title,
  description,
  items,
}: AlternatingStorySectionProps) {
  return (
    <div className="mx-auto w-full max-w-[1120px] rounded-[32px] bg-[color:var(--v0-story-surface)] px-4 py-8 sm:px-7 sm:py-10 lg:px-12 lg:py-14">
      <div className="mx-auto max-w-[860px] space-y-4 text-center">
        <p className="v0-eyebrow">{eyebrow}</p>
        <h2
          className="text-balance text-[clamp(2rem,3.2vw,3.25rem)] font-bold leading-[1.02] tracking-[-0.045em] text-[color:var(--v0-story-title)]"
          style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}
        >
          {title}
        </h2>
        <p className="mx-auto max-w-[760px] text-base leading-8 text-[color:var(--v0-story-body)]">{description}</p>
      </div>

      <div className="mt-10 grid gap-14 lg:mt-14 lg:gap-20">
        {items.map((item, index) => {
          const imageFirst = index % 2 === 0;
          const mediaWrapperClass = imageFirst ? "lg:order-1" : "lg:order-2";
          const textWrapperClass = imageFirst ? "lg:order-2" : "lg:order-1";

          return (
            <article
              key={item.id}
              className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16"
            >
              <div className={["mx-auto w-full max-w-[500px]", mediaWrapperClass].join(" ")}>
                <div className="relative aspect-[1.18/0.88] overflow-hidden rounded-[14px] shadow-[0_22px_56px_-40px_rgba(15,23,42,0.38)]">
                  <Image
                    src={item.image.src}
                    alt={item.image.alt}
                    fill
                    unoptimized
                    sizes="(max-width: 1024px) 100vw, 38vw"
                    className="object-contain"
                  />
                </div>
              </div>

              <div className={["mx-auto w-full max-w-[500px] space-y-4", textWrapperClass].join(" ")}>
                <p className="text-xs font-bold uppercase tracking-[0.24em] text-[color:var(--v0-story-accent)]">{item.badge}</p>
                <h3
                  className="text-balance text-[clamp(1.9rem,2.9vw,3rem)] font-bold leading-[1.06] tracking-[-0.04em] text-[color:var(--v0-story-title)]"
                  style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}
                >
                  {item.title}
                </h3>
                <p className="text-base leading-8 text-[color:var(--v0-story-body)]">{item.description}</p>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
