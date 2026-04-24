import type { V0ToolSlug } from "@/config/v0-content";
import type { Locale } from "@/types/marketing";

export interface ToolLandingMetric {
  label: string;
  value: string;
  helper: string;
}

export interface ToolLandingSectionItem {
  title: string;
  description: string;
}

export interface ToolLandingStep {
  title: string;
  description: string;
}

export interface ToolLandingExperience {
  providerLabel: string;
  providerDescription: string;
  heroSummary: string;
  heroTags: string[];
  metrics: ToolLandingMetric[];
  support: {
    eyebrow: string;
    title: string;
    description: string;
    bullets: string[];
  };
  blueprint: {
    eyebrow: string;
    title: string;
    description: string;
    zones: ToolLandingSectionItem[];
  };
  layout: {
    eyebrow: string;
    title: string;
    description: string;
    items: ToolLandingSectionItem[];
  };
  workflow: {
    eyebrow: string;
    title: string;
    description: string;
    steps: ToolLandingStep[];
  };
  checklist: {
    eyebrow: string;
    title: string;
    description: string;
    items: string[];
  };
}

/**
 * 工具详情页的差异化信息架构配置。
 *
 * 设计原则：
 * 1. 同一套组件骨架服务所有工具页，避免继续在 JSX 内部堆叠分支；
 * 2. 每个工具只声明“能力来源、页面主任务、参数区块、审核清单”；
 * 3. 非中文站点暂时复用英文基线，保证结构统一后再补足精细化翻译。
 */
const enExperiences: Record<V0ToolSlug, ToolLandingExperience> = {
  "background-remover": {
    providerLabel: "ByteDance veImageX Background Removal",
    providerDescription: "Keep the subject, remove the scene, and export a transparent or studio-ready asset.",
    heroSummary:
      "This page should feel like a fast cutout station: upload first, inspect the extracted silhouette immediately, then refine edge quality and export format without opening a full editor.",
    heroTags: ["Transparent PNG", "Edge cleanup", "Studio white"],
    metrics: [
      { label: "Official support", value: "Subject isolation", helper: "Built around complex background removal." },
      { label: "Page priority", value: "Fast cutout", helper: "The first screen should show the subject, not marketing copy." },
      { label: "Success signal", value: "Clean edges", helper: "Hair, glass, and soft contour details stay readable." },
    ],
    support: {
      eyebrow: "Why This Layout",
      title: "Put the silhouette review ahead of every secondary control",
      description:
        "The official capability is centered on preserving the main subject while removing the background, so the product page should make edge confidence and export readiness visible from the first viewport.",
      bullets: [
        "Make upload and automatic subject preview the first action above the fold.",
        "Keep the parameter rail narrow: recognition mode, edge treatment, feather strength, and output format are enough.",
        "Lock the result area around transparent versus white-background review, then offer a direct download CTA.",
      ],
    },
    blueprint: {
      eyebrow: "Page Blueprint",
      title: "A cutout page should read like a three-zone production board",
      description: "The UI should explain itself in one glance: source image, edge controls, and exportable result.",
      zones: [
        { title: "Upload and subject preview", description: "Drag the source image in, auto-detect the subject, and show the original dimensions immediately." },
        { title: "Edge tuning rail", description: "Expose feathering, edge processing, and output mode without hiding them behind drawers." },
        { title: "Transparent and white-back result stage", description: "Keep the result large, with a direct comparison and a prominent download action." },
      ],
    },
    layout: {
      eyebrow: "Key Surfaces",
      title: "Each surface has one job",
      description: "The page stays calm when every region only answers one operational question.",
      items: [
        { title: "Hero stage", description: "Promise clean extraction and show the input/result pairing immediately." },
        { title: "Control rail", description: "Let users fine-tune edge behavior without forcing a deep settings panel." },
        { title: "Result footer", description: "Confirm export format, original-size handling, and final download in one place." },
      ],
    },
    workflow: {
      eyebrow: "Run Flow",
      title: "Three actions are enough",
      description: "The cutout workflow should feel closer to approval than to editing.",
      steps: [
        { title: "Upload a product or portrait image", description: "The page should immediately surface subject clarity, image dimensions, and whether the outline looks usable." },
        { title: "Adjust edge behavior only when needed", description: "Most runs should finish after a small feather or edge-processing adjustment, not a long control sequence." },
        { title: "Review the export and download", description: "The final state should clearly separate transparent-background assets from white-background studio outputs." },
      ],
    },
    checklist: {
      eyebrow: "Review Checklist",
      title: "What operators should verify before shipping",
      description: "A good cutout page closes with objective visual checks instead of generic success copy.",
      items: [
        "Thin edges such as hair, straps, or transparent materials remain continuous.",
        "The subject is centered and does not lose important contour detail.",
        "Transparent export and white-background export both remain available as explicit outcomes.",
      ],
    },
  },
  "image-upscaler": {
    providerLabel: "ByteDance veImageX Super Resolution",
    providerDescription: "Upscale lower-resolution images while preserving clarity and texture.",
    heroSummary:
      "The upscaler page should be the calmest tool page in the system: one upload, one scale choice, one detail review surface, and no unnecessary prompt fields.",
    heroTags: ["2x preset", "4x preset", "Texture review"],
    metrics: [
      { label: "Official support", value: "2x to 8x", helper: "The API supports super-resolution magnification by ratio." },
      { label: "Current product phase", value: "2x and 4x", helper: "Expose the fastest presets first, then expand only if usage proves it." },
      { label: "Success signal", value: "Sharper detail", helper: "Textiles, edges, and product texture should look cleaner at 100% zoom." },
    ],
    support: {
      eyebrow: "Why This Layout",
      title: "Remove everything that distracts from scale and sharpness",
      description:
        "The official capability is ratio-driven, so the page should not pretend to be a creative editor. The user is here to choose a scale, inspect clarity, and export.",
      bullets: [
        "Keep the first action focused on upload and input quality confirmation.",
        "Present scale selection as a short preset row rather than a dense control form.",
        "Reserve most of the page for a large before/after stage and a zoom-friendly result panel.",
      ],
    },
    blueprint: {
      eyebrow: "Page Blueprint",
      title: "The page should feel like a resolution lab",
      description: "Everything in the layout should reinforce comparison and measurable sharpness.",
      zones: [
        { title: "Input quality summary", description: "Show original dimensions, file name, and a short note on whether the source is suitable for upscale." },
        { title: "Scale preset switch", description: "Keep 2x and 4x as one-click choices with a concise latency expectation beside them." },
        { title: "Detail comparison stage", description: "Make room for the result, latency, provider trace, and a downloadable HD file." },
      ],
    },
    layout: {
      eyebrow: "Key Surfaces",
      title: "Clarity work benefits from deliberate silence",
      description: "The page looks premium when chrome gets out of the way and the image does the talking.",
      items: [
        { title: "Hero stage", description: "Lead with sharper-detail language and keep the description operational, not aspirational." },
        { title: "Preset rail", description: "Scale selection should be visible and immediate, never buried in advanced settings." },
        { title: "Inspection surface", description: "Give the result enough space to assess texture, edges, and artifact cleanup." },
      ],
    },
    workflow: {
      eyebrow: "Run Flow",
      title: "Upscaling is a narrow decision loop",
      description: "Users should be able to decide within seconds whether the file is ready to reuse.",
      steps: [
        { title: "Upload the lower-resolution source", description: "Show the original size first so users understand how much headroom they need." },
        { title: "Choose 2x or 4x", description: "The page should frame the decision as speed versus detail recovery, not as a long settings exercise." },
        { title: "Inspect and export the sharper file", description: "The result area should keep clarity comparison, provider trace, and download action tightly grouped." },
      ],
    },
    checklist: {
      eyebrow: "Review Checklist",
      title: "The result should survive a zoomed inspection",
      description: "A successful upscale needs objective review points, not just a larger file size.",
      items: [
        "Texture detail looks cleaner without obvious ringing or false sharpening.",
        "Edges on products, text, or faces remain natural after magnification.",
        "The exported result clearly communicates which scale preset was used.",
      ],
    },
  },
  "magic-eraser": {
    providerLabel: "ByteDance veImageX Image Erase",
    providerDescription: "Repair local regions with a mask and erase configuration instead of a full-scene rewrite.",
    heroSummary:
      "The magic eraser page should behave like a repair desk: the mask editor must be visible, the prompt should describe what to remove, and the page must reassure users that the untouched area stays stable.",
    heroTags: ["Mask first", "Local repair", "Prompt-guided"],
    metrics: [
      { label: "Official support", value: "Erase with config", helper: "The API exposes model discovery and erase-result generation." },
      { label: "Page priority", value: "Visible masking", helper: "The selection tool is more important than decorative hero content." },
      { label: "Success signal", value: "Localized repair", helper: "The edited region blends in while the rest of the image stays intact." },
    ],
    support: {
      eyebrow: "Why This Layout",
      title: "A repair tool should foreground the editable region",
      description:
        "This capability is not a generic text-to-image surface. The page should start with selection and repair intent, so users understand that the change is local and controlled.",
      bullets: [
        "Keep brush and box selection visible in the main stage instead of hiding them under a secondary action.",
        "Pair the prompt with a strong hint that the rest of the image should remain unchanged.",
        "Use the result area to compare the repaired patch, not only the full-frame image.",
      ],
    },
    blueprint: {
      eyebrow: "Page Blueprint",
      title: "The UI should make repair intent explicit",
      description: "Users need to understand where the model will edit, what it will remove, and how to validate the patch.",
      zones: [
        { title: "Mask canvas", description: "The upload stage doubles as a selection surface, with brush and box tools ready by default." },
        { title: "Removal instruction panel", description: "Prompt copy should sit next to the mask so users can describe the target while seeing the selected area." },
        { title: "Repair review stage", description: "Show the cleaned result beside the input, with localized comparison and export action." },
      ],
    },
    layout: {
      eyebrow: "Key Surfaces",
      title: "The page should feel precise rather than broad",
      description: "Precision comes from visible selection state, explicit prompt scope, and close-range review.",
      items: [
        { title: "Masking surface", description: "Let users mark the target area before they think about the wording." },
        { title: "Prompt rail", description: "Prompt hints should teach users to keep the edit narrow and the rest unchanged." },
        { title: "Result and inspection", description: "Success means the patch blends naturally, not just that the object disappeared." },
      ],
    },
    workflow: {
      eyebrow: "Run Flow",
      title: "Repair is a controlled three-step loop",
      description: "The page should guide users from selection to instruction to verification without ambiguity.",
      steps: [
        { title: "Upload and mark the target", description: "The canvas should encourage rough box selection first, then edge cleanup with the brush." },
        { title: "Describe the removal", description: "Prompt guidance should help users specify the object and protect the untouched parts of the image." },
        { title: "Compare the repaired output", description: "Keep both the original and repaired views close so defects are easy to spot before download." },
      ],
    },
    checklist: {
      eyebrow: "Review Checklist",
      title: "Repair quality should be checked locally and globally",
      description: "A good erase page tells users exactly what to look for before they export.",
      items: [
        "Texture, lighting, and perspective around the erased region stay coherent.",
        "No obvious seams appear at the edge of the mask.",
        "The untouched part of the image remains visually stable after the repair.",
      ],
    },
  },
  "change-background": {
    providerLabel: "ByteDance veImageX Ecommerce Creative Flow",
    providerDescription: "Use reference-image driven generation and scene instructions for product photography and restaging.",
    heroSummary:
      "The change-background page should feel like an art-directed product photography setup: first anchor the subject, then choose a scene preset, then write lighting and mood guidance that shapes the final shot.",
    heroTags: ["Scene presets", "Prompt direction", "Product photography"],
    metrics: [
      { label: "Official support", value: "Creative flow", helper: "The official docs place this under ecommerce generation through configurable flows." },
      { label: "Page priority", value: "Subject to scene", helper: "Users need both a reference image and a scene direction, not only a prompt box." },
      { label: "Success signal", value: "Campaign-ready image", helper: "The result should look intentional enough for storefronts and ad creatives." },
    ],
    support: {
      eyebrow: "Why This Layout",
      title: "Treat background change as a staged production workflow",
      description:
        "Because the official path is reference-driven generation instead of a tiny filter setting, the page should present scene selection, prompt direction, and result review as equal citizens.",
      bullets: [
        "Start with the isolated subject and keep subject integrity visible throughout the page.",
        "Show scene presets beside the prompt so users can combine structured choices with free-text direction.",
        "Let the result area emphasize commercial outputs such as storefront, campaign, or lifestyle variants.",
      ],
    },
    blueprint: {
      eyebrow: "Page Blueprint",
      title: "A restaging page needs subject, scene, and finish in one frame",
      description: "The layout should feel more like a director board than a generic image editor.",
      zones: [
        { title: "Subject input stage", description: "Keep the uploaded product or portrait visible, with a note on cutout quality and reference readiness." },
        { title: "Scene and lighting panel", description: "Pair preset chips with prompt guidance for mood, camera angle, and material finish." },
        { title: "Campaign result stage", description: "Give the output enough space for scene review, variant comparison, and direct export." },
      ],
    },
    layout: {
      eyebrow: "Key Surfaces",
      title: "The page should guide art direction, not overwhelm it",
      description: "Restraint matters here: a few strong scene controls beat a wall of style toggles.",
      items: [
        { title: "Subject rail", description: "Confirm the source image is ready for restaging and show where the subject will anchor the composition." },
        { title: "Scene selector", description: "Use a small set of presets such as studio, lifestyle, and outdoor before free-form refinement." },
        { title: "Result stage", description: "Keep the generated scene large enough for commercial review and asset download." },
      ],
    },
    workflow: {
      eyebrow: "Run Flow",
      title: "The restaging flow should feel like shot planning",
      description: "Users should move from product integrity to scene direction to final campaign review in one linear path.",
      steps: [
        { title: "Upload the subject image", description: "The page should make the source subject feel anchored before any new background is generated." },
        { title: "Choose a scene and write direction", description: "Preset scenes narrow the choice quickly, while the prompt adds lighting, mood, and merchandising intent." },
        { title: "Review the generated composition", description: "The result should be checked like a product photo: composition, shadows, subject fidelity, and download readiness." },
      ],
    },
    checklist: {
      eyebrow: "Review Checklist",
      title: "Commercial restaging requires a stricter finish review",
      description: "A premium result is judged by continuity and merchandising fit, not only by novelty.",
      items: [
        "The subject shape, color, and key product details remain faithful to the source image.",
        "The new scene matches the chosen mood, lighting direction, and commercial context.",
        "Shadows and reflections look plausible enough for storefront or campaign use.",
      ],
    },
  },
  "watermark-remover": {
    providerLabel: "ByteDance veImageX Watermark Cleanup",
    providerDescription: "Clean overlays, logos, and promotional clutter from an image before reuse.",
    heroSummary:
      "This page should stay narrower than the other tools: upload, identify overlay cleanup intent, review the restored image, and decide whether the asset is reusable.",
    heroTags: ["Overlay cleanup", "Logo removal", "Reuse review"],
    metrics: [
      { label: "Official support", value: "Overlay cleanup", helper: "Designed for logos, watermark text, and clutter overlays." },
      { label: "Page priority", value: "Reuse decision", helper: "The interface should help users decide whether the output is publishable." },
      { label: "Success signal", value: "Cleaner frame", helper: "The removal should reduce distraction without damaging the remaining image." },
    ],
    support: {
      eyebrow: "Why This Layout",
      title: "Keep expectations realistic and the review explicit",
      description:
        "Watermark removal works best when the page sets a narrow scope and leads users into a clear reuse decision instead of overselling perfect invisibility.",
      bullets: [
        "Lead with upload and overlay inspection, not with broad creative claims.",
        "Use the result area to emphasize before/after review and residual artifact checks.",
        "Make the final CTA about downloading a cleaned asset only after the user verifies quality.",
      ],
    },
    blueprint: {
      eyebrow: "Page Blueprint",
      title: "A straightforward cleanup page is enough",
      description: "The layout should stay compact and honest about what this tool is for.",
      zones: [
        { title: "Upload and overlay scan", description: "Show where the logo or text mark sits in the source image before execution." },
        { title: "Cleanup detail panel", description: "Explain that the run targets overlay removal and preserves the remaining frame as much as possible." },
        { title: "Reuse review stage", description: "Present the cleaned output with download and a short reuse decision checklist." },
      ],
    },
    layout: {
      eyebrow: "Key Surfaces",
      title: "Honesty is part of the design",
      description: "A clean layout should make the tool feel trustworthy by keeping the scope narrow and visible.",
      items: [
        { title: "Input inspection", description: "Help users see whether the overlay is small, local, and realistic to remove." },
        { title: "Execution note", description: "Set the expectation that this is a careful cleanup pass, not magic." },
        { title: "Result review", description: "Focus on residual artifacts and whether the image is ready to reuse." },
      ],
    },
    workflow: {
      eyebrow: "Run Flow",
      title: "The flow ends with a reuse judgment",
      description: "Users should know quickly whether the cleaned image is usable for the next step.",
      steps: [
        { title: "Upload the watermarked image", description: "The page should make the overlay easy to identify before starting the run." },
        { title: "Run cleanup and inspect the area", description: "Keep the cleaned result close to the source so residual artifacts are obvious." },
        { title: "Download only if the image passes review", description: "The page should close with a clear reuse decision instead of a generic success state." },
      ],
    },
    checklist: {
      eyebrow: "Review Checklist",
      title: "A reusable image should pass these checks",
      description: "The page should teach users how to validate cleanup quality before export.",
      items: [
        "The removed overlay area does not leave obvious ghosting or texture breaks.",
        "The remaining content still looks coherent at the original viewing size.",
        "The final file is worth reusing instead of discarding the asset entirely.",
      ],
    },
  },
};

const zhExperiences: Record<V0ToolSlug, ToolLandingExperience> = {
  "background-remover": {
    providerLabel: "字节跳动 veImageX 智能背景移除",
    providerDescription: "保留主体、移除场景背景，并输出透明底或白底电商图。",
    heroSummary:
      "该页面应聚焦高效抠图流程：上传后即时展示主体轮廓，再提供边缘优化与导出设置，确保用户在最短路径内完成可交付结果。",
    heroTags: ["透明底 PNG", "边缘修整", "白底电商图"],
    metrics: [
      { label: "官方能力", value: "主体隔离", helper: "围绕复杂背景移除与主体保留。" },
      { label: "页面主任务", value: "快速抠图", helper: "首屏重点应放在主体轮廓质量，而非营销叙述。" },
      { label: "完成标准", value: "边缘干净", helper: "发丝、玻璃和软边缘也能保持可读。" },
    ],
    support: {
      eyebrow: "为什么这么设计",
      title: "先建立主体轮廓可信度，再提供必要参数控制",
      description:
        "该能力的核心目标是“保留主体并移除背景”。因此首屏应优先呈现轮廓质量与导出预期，再引导参数调整。",
      bullets: [
        "首屏应直接提供上传区与主体预览，便于用户快速判断抠图可行性。",
        "参数区保持克制，只保留识别模式、边缘处理、羽化强度和导出格式。",
        "结果区围绕透明底与白底结果展开，并固定下载 CTA，减少来回跳转。",
      ],
    },
    blueprint: {
      eyebrow: "页面蓝图",
      title: "抠图页最合理的是三段式生产看板",
      description: "页面结构应在首屏清晰表达：左侧原图、中部边缘控制、右侧可下载结果。",
      zones: [
        { title: "上传与主体预检", description: "上传后应即时展示原图尺寸、文件名与主体轮廓预期。" },
        { title: "边缘调节栏", description: "羽化、边缘处理与导出模式应保持直观可见，避免隐藏在深层交互中。" },
        { title: "透明底 / 白底结果舞台", description: "结果区域足够大，支持原图对比，并把下载动作固定在可见区域。" },
      ],
    },
    layout: {
      eyebrow: "页面核心区",
      title: "各区域职责清晰，提升生产效率",
      description: "当每个区域承担单一职责时，页面更稳定，用户决策也更高效。",
      items: [
        { title: "首屏舞台", description: "先承诺干净抠图，并用原图/结果并列建立结果感。" },
        { title: "参数边栏", description: "允许用户微调边缘，但不制造一整套复杂编辑器心智。" },
        { title: "结果底栏", description: "把导出格式、原尺寸保留和最终下载收束到一个区域。" },
      ],
    },
    workflow: {
      eyebrow: "操作动线",
      title: "以三步流程完成抠图交付",
      description: "流程应围绕上传、优化与导出，避免冗余交互。",
      steps: [
        { title: "上传商品图或人像图", description: "页面应先反馈源图清晰度、尺寸信息与主体识别难度。" },
        { title: "只在必要时调边缘", description: "多数场景仅需轻量羽化或边缘处理，应避免引导过度参数操作。" },
        { title: "复核结果并下载", description: "最后阶段要明确区分透明底资产和白底电商图两种交付结果。" },
      ],
    },
    checklist: {
      eyebrow: "质检清单",
      title: "导出前的重点验收项",
      description: "页面应提供明确、可执行的质量检查标准。",
      items: [
        "发丝、肩带、玻璃边缘等细小区域没有断裂或吃边。",
        "主体位置稳定，没有丢失关键轮廓细节。",
        "透明底导出和白底导出都是显式可见的结果选项。",
      ],
    },
  },
  "image-upscaler": {
    providerLabel: "字节跳动 veImageX 图像超分辨率",
    providerDescription: "把低分辨率图片放大到更高尺寸，同时尽量保留清晰度与纹理细节。",
    heroSummary:
      "图像放大页面应保持结构克制：聚焦输入图、倍率选择与细节复核，避免引入与任务无关的复杂参数。",
    heroTags: ["2 倍预设", "4 倍预设", "纹理复核"],
    metrics: [
      { label: "官方能力", value: "2 至 8 倍", helper: "官方超分接口按倍率获取结果图。" },
      { label: "当前产品阶段", value: "2 倍 / 4 倍", helper: "首期前台先给最常用的快速预设。" },
      { label: "完成标准", value: "细节更清晰", helper: "布料纹理、商品边缘与局部细节在 100% 下更稳定。" },
    ],
    support: {
      eyebrow: "为什么这么设计",
      title: "将用户注意力集中在倍率与清晰度评估",
      description:
        "该能力本质是“按指定倍率进行超分辨率增强”。页面应围绕倍率决策与清晰度结果评估展开，保持流程明确。",
      bullets: [
        "首屏先确认输入图质量，让用户知道源图是否值得放大。",
        "倍率选择做成短预设条，而不是密集表单。",
        "页面大部分空间都应该让给前后对比和细节放大复核区。",
      ],
    },
    blueprint: {
      eyebrow: "页面蓝图",
      title: "放大页应呈现为分辨率评估工作区",
      description: "所有布局都服务于对比和可衡量的清晰度提升。",
      zones: [
        { title: "输入质量摘要", description: "突出原图尺寸、文件名和是否适合放大的简短提示。" },
        { title: "倍率预设切换", description: "把 2 倍和 4 倍做成一键选择，并在旁边提示耗时预期。" },
        { title: "细节对比舞台", description: "结果区应容纳大图预览、延迟信息、供应商轨迹和高清下载。" },
      ],
    },
    layout: {
      eyebrow: "页面核心区",
      title: "清晰度工具应采用克制而稳定的界面",
      description: "减少无关装饰，确保用户将注意力集中在图像细节变化上。",
      items: [
        { title: "首屏舞台", description: "以“细节清晰度提升”作为核心承诺，文案保持客观、可验证。" },
        { title: "预设栏", description: "倍率选择应直接可见，避免放入高层级设置中增加操作成本。" },
        { title: "复核区", description: "给结果足够大空间，让用户真正看清纹理、边缘和压缩伪影。" },
      ],
    },
    workflow: {
      eyebrow: "操作动线",
      title: "放大流程应形成清晰的决策闭环",
      description: "用户应在短时间内完成倍率选择、效果判断与结果导出。",
      steps: [
        { title: "上传低清原图", description: "先显示原图尺寸，让用户知道自己到底在放大什么级别的素材。" },
        { title: "选择 2 倍或 4 倍", description: "页面应将决策表达为“处理速度与细节恢复”的平衡，而非冗长参数配置。" },
        { title: "复核并导出高清图", description: "结果区把清晰度对比、provider trace 和下载动作紧凑地放在一起。" },
      ],
    },
    checklist: {
      eyebrow: "质检清单",
      title: "放大结果需通过细节级验收",
      description: "成功标准不在于分辨率数值增大，而在于细节表现更可信。",
      items: [
        "纹理细节更清晰，但没有明显振铃或假锐化。",
        "商品边缘、文字或人脸轮廓在放大后仍然自然。",
        "导出的结果能明确标识使用了哪个倍率预设。",
      ],
    },
  },
  "magic-eraser": {
    providerLabel: "字节跳动 veImageX 图像修复",
    providerDescription: "基于选区与擦除配置做局部修复，而不是整图重绘。",
    heroSummary:
      "魔法橡皮擦页面应聚焦局部修复：选区编辑需清晰可见，文字说明用于定义移除目标，并明确未选区域保持稳定的预期。",
    heroTags: ["选区优先", "局部修补", "提示词引导"],
    metrics: [
      { label: "官方能力", value: "图像修复", helper: "官方同时提供模型列表与擦除结果接口。" },
      { label: "页面主任务", value: "可见选区", helper: "对这个工具来说，选区比花哨首屏更重要。" },
      { label: "完成标准", value: "局部修补自然", helper: "修补区融入原图，其余区域尽量不变。" },
    ],
    support: {
      eyebrow: "为什么这么设计",
      title: "修复类页面应优先明确编辑范围",
      description:
        "该能力并非通用生成场景。页面应先明确“模型修改范围”，并围绕选区、修复意图与局部对比构建主流程。",
      bullets: [
        "主舞台应直接提供涂抹与框选能力，遮罩编辑不应被隐藏在二级交互中。",
        "提示词区要不断提醒用户描述目标，并约束其他区域保持原样。",
        "结果区应突出局部修补对比，而非仅展示整图结果。",
      ],
    },
    blueprint: {
      eyebrow: "页面蓝图",
      title: "页面要把修补意图表达得非常明确",
      description: "用户应快速理解模型修改范围、修改目标及结果验收方式。",
      zones: [
        { title: "遮罩画布", description: "上传后即进入可涂抹、可框选的主舞台，默认准备好修补工具。" },
        { title: "移除说明面板", description: "提示词区紧贴选区，方便用户一边看区域一边描述要消除的对象。" },
        { title: "修补结果复核区", description: "把原图和结果贴近摆放，支持局部前后对比和直接导出。" },
      ],
    },
    layout: {
      eyebrow: "页面核心区",
      title: "通过清晰选区状态建立可控性",
      description: "可控性来源于明确的编辑边界与一致的验收方式，而非堆叠更多控件。",
      items: [
        { title: "选区舞台", description: "让用户先把目标框准，再去想提示词怎么写。" },
        { title: "提示词边栏", description: "提示语应帮助用户把编辑范围写窄，把未编辑区域保护住。" },
        { title: "结果复核区", description: "验收标准应为修补自然与画面一致性，而非仅完成对象移除。" },
      ],
    },
    workflow: {
      eyebrow: "操作动线",
      title: "形成可控的三步修复闭环",
      description: "从选区、描述到验收的路径应保持线性和可预期。",
      steps: [
        { title: "上传并标记目标", description: "页面应鼓励先框选大区域，再用画笔补边。" },
        { title: "描述要移除的对象", description: "提示语帮助用户说明对象位置，并强调其他区域保持原图不变。" },
        { title: "对比修补结果", description: "原图和结果要贴近放，便于在下载前快速发现接缝或不自然区域。" },
      ],
    },
    checklist: {
      eyebrow: "质检清单",
      title: "局部修复需同时满足局部与全局质量",
      description: "页面应提供明确的验收要点，支持快速判断结果可用性。",
      items: [
        "被修补区域的纹理、光线和透视没有明显跳变。",
        "遮罩边缘没有出现明显接缝或糊边。",
        "未修改区域在整体视觉上保持稳定，没有被连带改坏。",
      ],
    },
  },
  "change-background": {
    providerLabel: "字节跳动 veImageX 电商万创 / 创意流",
    providerDescription: "通过参考图与场景指令生成商品摄影级换背景结果。",
    heroSummary:
      "换背景页面应采用商业摄影导向流程：先确定主体，再选择场景预设，最后补充光线与氛围说明，确保结果可用于正式商业交付。",
    heroTags: ["场景预设", "文字引导", "产品摄影"],
    metrics: [
      { label: "官方能力", value: "创意流生成", helper: "官方将这类能力归到电商万创，通过创意流实现生成图。" },
      { label: "页面主任务", value: "主体到场景", helper: "用户既需要参考图，也需要场景方向，而不只是 prompt。" },
      { label: "完成标准", value: "商业成片感", helper: "结果应达到电商主图或广告素材质量，而非简单拼接效果。" },
    ],
    support: {
      eyebrow: "为什么这么设计",
      title: "将换背景组织为可控的商业成片流程",
      description:
        "该能力本质上是基于参考图与创意流的受控生成，不是简单滤镜处理。页面需要同时覆盖主体输入、场景定义与结果复核。",
      bullets: [
        "首屏先稳住主体输入，让用户始终知道生成是围绕哪张原图展开。",
        "场景预设和提示词并列，帮助用户把结构化选择与自由描述结合起来。",
        "结果区应突出电商主图、生活方式图或广告图等商业交付方向，避免随机结果展示带来的预期偏差。",
      ],
    },
    blueprint: {
      eyebrow: "页面蓝图",
      title: "换背景页要同时容纳主体、场景和成片",
      description: "更合理的版式应接近导演看板逻辑，而非通用图像编辑器结构。",
      zones: [
        { title: "主体输入舞台", description: "固定显示商品或人像主体，并提供是否适合换背景流程的提示信息。" },
        { title: "场景与灯光面板", description: "用预设标签配合提示词，描述氛围、光线、镜头角度和材质表现。" },
        { title: "商业结果舞台", description: "结果区域足够大，用来复核构图、阴影和最终导出。" },
      ],
    },
    layout: {
      eyebrow: "页面核心区",
      title: "通过有限且高质量控制项引导美术方向",
      description: "以结构化场景控制替代冗余样式开关，可显著提升结果一致性与执行效率。",
      items: [
        { title: "主体边栏", description: "先确认源图主体是否稳定、是否适合做换背景。" },
        { title: "场景选择区", description: "先给少量高质量预设，比如影棚、生活方式、户外，再允许自由细化。" },
        { title: "结果舞台", description: "结果区应支持按商品摄影标准进行审核，而非快速浏览后直接通过。" },
      ],
    },
    workflow: {
      eyebrow: "操作动线",
      title: "流程应接近标准化棚拍策划",
      description: "从主体完整性、场景方向到商业复核应保持线性、清晰且可执行。",
      steps: [
        { title: "上传主体图", description: "让用户先确认主体已经稳住，再进入新背景生成。" },
        { title: "选场景并补充描述", description: "预设缩短决策时间，提示词负责补光线、氛围与陈列意图。" },
        { title: "复核成片并导出", description: "结果区按商品图标准检查：构图、阴影、主体还原度与下载可用性。" },
      ],
    },
    checklist: {
      eyebrow: "质检清单",
      title: "商业换背景需执行更严格验收",
      description: "高质量结果应满足直接进入商用素材链路的交付标准。",
      items: [
        "主体形态、颜色和关键产品细节与原图保持一致。",
        "新场景符合选择的氛围、光线方向和商业语境。",
        "阴影、反射和空间关系足够自然，能用于商品页或投放图。",
      ],
    },
  },
  "watermark-remover": {
    providerLabel: "字节跳动 veImageX 电商牛皮癣擦除",
    providerDescription: "去除水印、Logo 和图片中的促销覆盖层，帮助资产回收复用。",
    heroSummary:
      "去水印页面应采用紧凑流程：上传、识别覆盖层、复核清理结果并判断复用价值，避免扩展为泛创意编辑场景。",
    heroTags: ["覆盖层清理", "Logo 擦除", "复用判断"],
    metrics: [
      { label: "官方能力", value: "覆盖物清理", helper: "针对 Logo、水印文字和促销牛皮癣信息。" },
      { label: "页面主任务", value: "复用判断", helper: "页面最终要帮助用户判断这张图还能不能继续用。" },
      { label: "完成标准", value: "画面更干净", helper: "去除干扰物，同时尽量保留原图可用区域。" },
    ],
    support: {
      eyebrow: "为什么这么设计",
      title: "建立真实预期，提升结果可信度",
      description:
        "去水印能力对边界预期更敏感。页面应保持克制，突出上传、结果复核与复用判断，避免过度承诺。",
      bullets: [
        "首屏应聚焦上传入口与覆盖层位置预览，减少泛化营销信息干扰。",
        "结果区要强调前后对比和残留痕迹检查。",
        "下载动作应建立在复核完成之后，避免默认直接导出。",
      ],
    },
    blueprint: {
      eyebrow: "页面蓝图",
      title: "简单直接的清理页就足够了",
      description: "布局越诚实，工具越可信。",
      zones: [
        { title: "上传与覆盖层扫描", description: "上传后应清晰标注 Logo 或文字覆盖层在原图中的位置。" },
        { title: "清理说明区", description: "需明确该流程属于覆盖物清理，而非整图创意重绘。" },
        { title: "复用审核区", description: "把结果图、下载按钮和复用判断收束到一起。" },
      ],
    },
    layout: {
      eyebrow: "页面核心区",
      title: "克制的信息结构有助于提升可信度",
      description: "当工具边界与能力范围表达清晰时，用户更容易形成稳定信任。",
      items: [
        { title: "输入检查区", description: "先帮助用户判断覆盖物是否局部、是否适合清理。" },
        { title: "执行说明区", description: "说明应强调该流程为审慎清理过程，结果需按标准复核。" },
        { title: "结果审核区", description: "最终关注的是残留伪影和是否值得继续复用。" },
      ],
    },
    workflow: {
      eyebrow: "操作动线",
      title: "最终环节应是复用价值判断",
      description: "页面应帮助用户快速判断结果是进入下载复用，还是中止使用。",
      steps: [
        { title: "上传带覆盖物的图片", description: "页面要先把覆盖物位置看清楚，再进入执行。" },
        { title: "执行清理并检查目标区域", description: "结果图和原图贴近对比，残留问题才容易被发现。" },
        { title: "确认可复用后再下载", description: "页面不应仅提供“成功”提示，而应支持明确的复用决策。" },
      ],
    },
    checklist: {
      eyebrow: "质检清单",
      title: "通过验收后再进入复用流程",
      description: "页面应提供清晰验收标准，支持可追溯的复用决策。",
      items: [
        "去除区域没有明显鬼影、纹理破损或突兀色块。",
        "画面剩余主体和背景在正常浏览尺寸下依然自然。",
        "最终结果应具备保留价值并可进入后续素材流程，避免低质量勉强复用。",
      ],
    },
  },
};

export function getToolLandingExperience(locale: Locale, slug: string): ToolLandingExperience | null {
  const normalizedSlug = slug as V0ToolSlug;
  if (!(normalizedSlug in enExperiences)) {
    return null;
  }

  if (locale === "zh-CN") {
    return zhExperiences[normalizedSlug];
  }

  return enExperiences[normalizedSlug];
}
