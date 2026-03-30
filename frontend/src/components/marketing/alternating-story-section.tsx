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
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <div className="space-y-4">
        <p className="v0-eyebrow">{eyebrow}</p>
        <h2
          className="text-pretty text-4xl font-semibold leading-[0.94] tracking-[-0.065em] text-[color:var(--v0-text)] sm:text-[3.2rem]"
          style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}
        >
          {title}
        </h2>
        <p className="max-w-[820px] text-base leading-8 text-[color:var(--v0-text-2)]">{description}</p>
      </div>

      <div className="grid gap-6">
        {items.map((item, index) => {
          const imageFirst = index % 2 === 0;
          const mediaWrapperClass = imageFirst ? "lg:order-1" : "lg:order-2";
          const textWrapperClass = imageFirst ? "lg:order-2" : "lg:order-1";

          return (
            <article
              key={item.id}
              className="grid items-center gap-5 rounded-[30px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] p-4 shadow-[var(--v0-shadow)] backdrop-blur-xl lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:p-5"
            >
              <div className={mediaWrapperClass}>
                <div className="relative overflow-hidden rounded-[24px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-2">
                  <div className="relative aspect-[1.18/0.88] overflow-hidden rounded-[18px]">
                    <Image
                      src={item.image.src}
                      alt={item.image.alt}
                      fill
                      unoptimized
                      sizes="(max-width: 1024px) 100vw, 44vw"
                      className="object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(5,7,11,0.04)_0%,rgba(5,7,11,0.22)_100%)]" />
                  </div>
                </div>
              </div>

              <div className={["space-y-3", textWrapperClass].join(" ")}>
                <p className="v0-eyebrow">{item.badge}</p>
                <h3 className="text-2xl font-semibold tracking-[-0.04em] text-[color:var(--v0-text)]">{item.title}</h3>
                <p className="text-sm leading-7 text-[color:var(--v0-text-2)]">{item.description}</p>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
