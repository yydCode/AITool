import type { Locale } from "@/types/marketing";

export interface ToolWorkspaceOption {
  key: string;
  label: string;
  defaultValue: string;
  choices: Array<{
    value: string;
    label: string;
  }>;
}

export interface ToolWorkspaceCopy {
  fileLabel: string;
  fileHint: string;
  promptLabel?: string;
  promptPlaceholder?: string;
  promptHint?: string;
  option?: ToolWorkspaceOption;
  resultTitle: string;
  resultEmpty: string;
  compareTitle: string;
  downloadLabel: string;
}

const toolWorkspaceCopyMap: Record<Locale, Record<string, ToolWorkspaceCopy>> = {
  en: {
    "background-remover": {
      fileLabel: "Upload the image to isolate",
      fileHint: "Best for products, portraits, and assets that need subject isolation or a clean studio-white background.",
      option: {
        key: "output_format",
        label: "Output format",
        defaultValue: "png",
        choices: [
          { value: "png", label: "PNG" },
          { value: "webp", label: "WebP" },
        ],
      },
      resultTitle: "Isolated subject result",
      resultEmpty: "The isolated subject or white-background studio version will appear here after execution.",
      compareTitle: "Before and after",
      downloadLabel: "Download isolated result",
    },
    "image-upscaler": {
      fileLabel: "Upload the image to upscale",
      fileHint: "Best for low-res product shots, compressed portraits, and campaign images that need detail recovery.",
      option: {
        key: "scale",
        label: "Upscale factor",
        defaultValue: "2",
        choices: [
          { value: "2", label: "2x" },
          { value: "4", label: "4x" },
        ],
      },
      resultTitle: "Upscaled result",
      resultEmpty: "The enhanced high-resolution image will appear here after execution.",
      compareTitle: "Clarity comparison",
      downloadLabel: "Download HD image",
    },
    "magic-eraser": {
      fileLabel: "Upload the image to clean up",
      fileHint: "After upload, use brush or box selection to lock the erase area, then describe the target to remove while keeping the rest of the image unchanged.",
      promptLabel: "Removal instruction",
      promptPlaceholder: "Example: remove the person in white on the left; if a brush or box mask is already set, only edit that selected region and keep the other people, table, background, lighting, and framing unchanged.",
      promptHint: "Use a box for the rough area first, then refine edges with the brush. In the prompt, still describe the target position and that everything else must remain unchanged.",
      resultTitle: "Localized removal result",
      resultEmpty: "The localized result will appear here after execution with the rest of the image kept as close to the original as possible.",
      compareTitle: "Localized removal before and after",
      downloadLabel: "Download localized result",
    },
    "change-background": {
      fileLabel: "Upload the subject image",
      fileHint: "Best for products, portraits, and branded visuals that need a new environment.",
      promptLabel: "Background prompt",
      promptPlaceholder: "Example: a bright premium studio backdrop with soft shadows for ecommerce product shots.",
      promptHint: "Describe the scene, lighting, and mood directly, or start from a preset style.",
      option: {
        key: "background_style",
        label: "Background style",
        defaultValue: "studio",
        choices: [
          { value: "studio", label: "Studio" },
          { value: "lifestyle", label: "Lifestyle" },
          { value: "outdoor", label: "Outdoor" },
        ],
      },
      resultTitle: "Background swap result",
      resultEmpty: "The new background version will appear here after execution.",
      compareTitle: "Background swap before and after",
      downloadLabel: "Download new background",
    },
    "watermark-remover": {
      fileLabel: "Upload the watermarked image",
      fileHint: "Best for corner logos, text watermarks, and translucent overlays.",
      resultTitle: "Watermark-free result",
      resultEmpty: "The cleaned image will appear here after execution.",
      compareTitle: "Watermark removal before and after",
      downloadLabel: "Download cleaned image",
    },
    default: {
      fileLabel: "Upload image",
      fileHint: "Upload an image to start.",
      promptLabel: "Prompt",
      promptPlaceholder: "Describe the result you want.",
      promptHint: "Include subject, style, and constraints for better results.",
      resultTitle: "Result",
      resultEmpty: "The image result will appear here after execution.",
      compareTitle: "Comparison",
      downloadLabel: "Download image",
    },
  },
  "zh-CN": {
    "background-remover": {
      fileLabel: "上传待抠图图片",
      fileHint: "适合商品图、人像和需要主体隔离或白底电商图的素材。",
      option: {
        key: "output_format",
        label: "导出格式",
        defaultValue: "png",
        choices: [
          { value: "png", label: "PNG" },
          { value: "webp", label: "WebP" },
        ],
      },
      resultTitle: "主体隔离结果",
      resultEmpty: "执行后会在这里显示主体隔离或白底影棚化结果图。",
      compareTitle: "原图与结果",
      downloadLabel: "下载隔离结果",
    },
    "image-upscaler": {
      fileLabel: "上传待放大图片",
      fileHint: "更适合低清商品图、压缩人像和细节不足的营销素材。",
      option: {
        key: "scale",
        label: "放大倍率",
        defaultValue: "2",
        choices: [
          { value: "2", label: "2 倍" },
          { value: "4", label: "4 倍" },
        ],
      },
      resultTitle: "放大结果",
      resultEmpty: "执行后会在这里显示高清结果图。",
      compareTitle: "清晰度对比",
      downloadLabel: "下载高清图",
    },
    "magic-eraser": {
      fileLabel: "上传需要消除元素的图片",
      fileHint: "上传后可通过涂抹或框选锁定消除范围，再用提示词说明要移除的目标，并约束其他区域保持原图不变。",
      promptLabel: "移除说明",
      promptPlaceholder: "例如：移除画面左侧穿白色衣服的人；如果已做涂抹或框选，只处理选区内目标，其他人物、桌面、背景、光线和构图保持不变。",
      promptHint: "建议先框出大致范围，再用涂抹补齐细节边缘；提示词里继续写清目标位置、外观和“其他区域保持原图不变”。",
      resultTitle: "局部移除结果",
      resultEmpty: "执行后会在这里显示只针对目标区域做处理、尽量保持原构图的结果图。",
      compareTitle: "局部移除前后",
      downloadLabel: "下载局部移除结果",
    },
    "change-background": {
      fileLabel: "上传主体图片",
      fileHint: "适合商品图、人像和需要换背景的品牌物料。",
      promptLabel: "背景描述",
      promptPlaceholder: "例如：明亮的高级工作室背景，柔和阴影，适合电商主图。",
      promptHint: "可以直接描述场景、灯光和风格，也可以先选一个预设方向。",
      option: {
        key: "background_style",
        label: "背景风格",
        defaultValue: "studio",
        choices: [
          { value: "studio", label: "影棚" },
          { value: "lifestyle", label: "生活方式" },
          { value: "outdoor", label: "户外" },
        ],
      },
      resultTitle: "换背景结果",
      resultEmpty: "执行后会在这里显示新的背景版本。",
      compareTitle: "换背景前后",
      downloadLabel: "下载新背景图",
    },
    "watermark-remover": {
      fileLabel: "上传带水印图片",
      fileHint: "适合角落 Logo、水印文字和半透明覆盖层。",
      resultTitle: "去水印结果",
      resultEmpty: "执行后会在这里显示去水印后的图片。",
      compareTitle: "去水印前后",
      downloadLabel: "下载结果图",
    },
    default: {
      fileLabel: "上传图片",
      fileHint: "上传一张图片开始执行。",
      promptLabel: "提示词",
      promptPlaceholder: "描述你想生成或编辑的结果。",
      promptHint: "建议写清主体、风格和约束。",
      resultTitle: "结果图",
      resultEmpty: "执行后会在这里显示图片结果。",
      compareTitle: "对比",
      downloadLabel: "下载图片",
    },
  },
  fr: {
    "background-remover": {
      fileLabel: "Importer l’image à isoler",
      fileHint: "Idéal pour les produits, portraits et visuels qui nécessitent une isolation du sujet ou un fond blanc studio.",
      option: {
        key: "output_format",
        label: "Format de sortie",
        defaultValue: "png",
        choices: [
          { value: "png", label: "PNG" },
          { value: "webp", label: "WebP" },
        ],
      },
      resultTitle: "Résultat d’isolation du sujet",
      resultEmpty: "Le sujet isolé ou la version fond blanc studio apparaîtra ici après exécution.",
      compareTitle: "Avant / après",
      downloadLabel: "Télécharger le résultat isolé",
    },
    "image-upscaler": {
      fileLabel: "Importer l’image à agrandir",
      fileHint: "Idéal pour les photos produit basse résolution, portraits compressés et visuels marketing manquant de détails.",
      option: {
        key: "scale",
        label: "Facteur d’agrandissement",
        defaultValue: "2",
        choices: [
          { value: "2", label: "2x" },
          { value: "4", label: "4x" },
        ],
      },
      resultTitle: "Résultat agrandi",
      resultEmpty: "L’image haute résolution améliorée apparaîtra ici après exécution.",
      compareTitle: "Comparaison de netteté",
      downloadLabel: "Télécharger l’image HD",
    },
    "magic-eraser": {
      fileLabel: "Importer l’image à nettoyer",
      fileHint: "Après import, utilisez le pinceau ou le cadre pour définir la zone, puis décrivez la cible à supprimer en conservant le reste intact.",
      promptLabel: "Instruction de suppression",
      promptPlaceholder: "Exemple : supprimer la personne en blanc à gauche ; si un masque est déjà défini, n’éditer que la zone sélectionnée et garder le reste inchangé.",
      promptHint: "Commencez par un cadre grossier puis affinez les bords au pinceau. Décrivez la cible et précisez que le reste doit rester identique.",
      resultTitle: "Résultat de suppression locale",
      resultEmpty: "Le résultat local apparaîtra ici après exécution, avec le reste de l’image conservé au plus proche de l’original.",
      compareTitle: "Avant / après suppression locale",
      downloadLabel: "Télécharger le résultat local",
    },
    "change-background": {
      fileLabel: "Importer l’image du sujet",
      fileHint: "Idéal pour les produits, portraits et visuels de marque qui nécessitent un nouvel environnement.",
      promptLabel: "Prompt de fond",
      promptPlaceholder: "Exemple : fond studio premium lumineux avec ombres douces pour un visuel e-commerce.",
      promptHint: "Décrivez directement la scène, la lumière et l’ambiance, ou partez d’un style prédéfini.",
      option: {
        key: "background_style",
        label: "Style d’arrière-plan",
        defaultValue: "studio",
        choices: [
          { value: "studio", label: "Studio" },
          { value: "lifestyle", label: "Lifestyle" },
          { value: "outdoor", label: "Outdoor" },
        ],
      },
      resultTitle: "Résultat de changement de fond",
      resultEmpty: "La nouvelle version de fond apparaîtra ici après exécution.",
      compareTitle: "Avant / après changement de fond",
      downloadLabel: "Télécharger le nouveau fond",
    },
    "watermark-remover": {
      fileLabel: "Importer l’image avec filigrane",
      fileHint: "Idéal pour les logos en coin, filigranes texte et superpositions translucides.",
      resultTitle: "Résultat sans filigrane",
      resultEmpty: "L’image nettoyée apparaîtra ici après exécution.",
      compareTitle: "Avant / après suppression du filigrane",
      downloadLabel: "Télécharger l’image nettoyée",
    },
    default: {
      fileLabel: "Importer une image",
      fileHint: "Importez une image pour commencer.",
      promptLabel: "Prompt",
      promptPlaceholder: "Décrivez le résultat que vous souhaitez.",
      promptHint: "Précisez le sujet, le style et les contraintes pour de meilleurs résultats.",
      resultTitle: "Résultat",
      resultEmpty: "Le résultat image apparaîtra ici après exécution.",
      compareTitle: "Comparaison",
      downloadLabel: "Télécharger l’image",
    },
  },
  es: {
    "background-remover": {
      fileLabel: "Sube la imagen a aislar",
      fileHint: "Ideal para productos, retratos y recursos que necesitan aislamiento de sujeto o fondo blanco tipo estudio.",
      option: {
        key: "output_format",
        label: "Formato de salida",
        defaultValue: "png",
        choices: [
          { value: "png", label: "PNG" },
          { value: "webp", label: "WebP" },
        ],
      },
      resultTitle: "Resultado de sujeto aislado",
      resultEmpty: "El sujeto aislado o la versión con fondo blanco aparecerá aquí tras la ejecución.",
      compareTitle: "Antes y después",
      downloadLabel: "Descargar resultado aislado",
    },
    "image-upscaler": {
      fileLabel: "Sube la imagen a ampliar",
      fileHint: "Ideal para fotos de producto de baja resolución, retratos comprimidos e imágenes de campaña con poca definición.",
      option: {
        key: "scale",
        label: "Factor de ampliación",
        defaultValue: "2",
        choices: [
          { value: "2", label: "2x" },
          { value: "4", label: "4x" },
        ],
      },
      resultTitle: "Resultado ampliado",
      resultEmpty: "La imagen mejorada en alta resolución aparecerá aquí tras la ejecución.",
      compareTitle: "Comparación de nitidez",
      downloadLabel: "Descargar imagen HD",
    },
    "magic-eraser": {
      fileLabel: "Sube la imagen para limpieza",
      fileHint: "Tras subirla, usa brocha o caja para definir el área y describe qué objetivo eliminar manteniendo intacto el resto.",
      promptLabel: "Instrucción de eliminación",
      promptPlaceholder: "Ejemplo: elimina a la persona de blanco de la izquierda; si ya hay máscara, edita solo esa zona y conserva lo demás.",
      promptHint: "Empieza con una caja para el área general y refina bordes con brocha. Indica posición del objetivo y que el resto no cambie.",
      resultTitle: "Resultado de eliminación local",
      resultEmpty: "El resultado local aparecerá aquí tras la ejecución, manteniendo el resto lo más parecido posible al original.",
      compareTitle: "Antes y después (eliminación local)",
      downloadLabel: "Descargar resultado local",
    },
    "change-background": {
      fileLabel: "Sube la imagen del sujeto",
      fileHint: "Ideal para productos, retratos y visuales de marca que necesitan un nuevo entorno.",
      promptLabel: "Descripción del fondo",
      promptPlaceholder: "Ejemplo: fondo de estudio premium brillante con sombras suaves para e-commerce.",
      promptHint: "Describe la escena, la iluminación y el estilo, o empieza desde un preset.",
      option: {
        key: "background_style",
        label: "Estilo de fondo",
        defaultValue: "studio",
        choices: [
          { value: "studio", label: "Studio" },
          { value: "lifestyle", label: "Lifestyle" },
          { value: "outdoor", label: "Outdoor" },
        ],
      },
      resultTitle: "Resultado de cambio de fondo",
      resultEmpty: "La nueva versión de fondo aparecerá aquí tras la ejecución.",
      compareTitle: "Antes y después del cambio de fondo",
      downloadLabel: "Descargar nuevo fondo",
    },
    "watermark-remover": {
      fileLabel: "Sube la imagen con marca de agua",
      fileHint: "Ideal para logos en esquina, texto con marca de agua y superposiciones translúcidas.",
      resultTitle: "Resultado sin marca de agua",
      resultEmpty: "La imagen limpia aparecerá aquí tras la ejecución.",
      compareTitle: "Antes y después de quitar marca de agua",
      downloadLabel: "Descargar imagen limpia",
    },
    default: {
      fileLabel: "Sube una imagen",
      fileHint: "Sube una imagen para empezar.",
      promptLabel: "Prompt",
      promptPlaceholder: "Describe el resultado que quieres generar o editar.",
      promptHint: "Incluye sujeto, estilo y restricciones para obtener mejores resultados.",
      resultTitle: "Resultado",
      resultEmpty: "El resultado de imagen aparecerá aquí tras la ejecución.",
      compareTitle: "Comparación",
      downloadLabel: "Descargar imagen",
    },
  },
};

/**
 * 工作区 copy 统一按 locale + tool slug 查表。
 *
 * 这样既保留当前强类型结构，也让未来新增语言时只需要补对应 catalog，
 * 不需要再回到组件或 helper 里写条件分支。
 */
export function getToolWorkspaceCopy(locale: Locale, slug: string): ToolWorkspaceCopy {
  const localeCopy = toolWorkspaceCopyMap[locale];
  return localeCopy[slug] ?? localeCopy.default;
}
