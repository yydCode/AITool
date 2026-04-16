import type { Locale } from "@/types/marketing";

export interface WorkspaceShellCopy {
  appTitle: string;
  workspaceTitle: string;
  workspaceDescription: string;
  currentToolLabel: string;
  switcherLabel: string;
  openSwitcherLabel: string;
  closeSwitcherLabel: string;
  loadingLabel: string;
  emptyLabel: string;
  notificationLabel: string;
  profileLabel: string;
  guestProfileLabel: string;
  sidebarBrandTitle: string;
  sidebarBrandSubtitle: string;
  sidebarHomeLabel: string;
  sidebarAssetsLabel: string;
  sidebarSettingsLabel: string;
}

export interface WorkspaceExecutionCopy {
  uploadRequiredError: string;
  maskBuildError: string;
  fileReadError: string;
  inspectorTitle: string;
  inspectorDescription: string;
  uploadLabel: string;
  chooseFileLabel: string;
  fileNotSelectedLabel: string;
  uploadHint: string;
  promptTitle: string;
  optionsTitle: string;
  maskTitle: string;
  metricsTitle: string;
  originalLabel: string;
  resultLabel: string;
  resultReady: string;
  resultWaiting: string;
  resultComplete: string;
  uploadEmptyTitle: string;
  uploadEmptyDescription: string;
  uploadAction: string;
  runningHint: string;
  resultEmptyTitle: string;
  resultEmptyDescription: string;
  toolMetaLabel: string;
  backgroundParameterTitle: string;
  recognitionTypeLabel: string;
  recognitionTypeGeneral: string;
  edgeProcessingLabel: string;
  edgeProcessingAuto: string;
  featherStrengthLabel: string;
  outputFormatLabel: string;
  keepOriginalSizeLabel: string;
  estimatedTimeLabel: string;
  estimatedTimeValue: string;
  outputCountLabel: (count: number) => string;
}

export interface WorkspaceCopy {
  shell: WorkspaceShellCopy;
  execution: WorkspaceExecutionCopy;
}

export const workspaceCopyCatalog: Record<Locale, WorkspaceCopy> = {
  en: {
    shell: {
      appTitle: "API Platform",
      workspaceTitle: "AI Studio",
      workspaceDescription: "Professional image workspace",
      currentToolLabel: "Tool",
      switcherLabel: "Tools",
      openSwitcherLabel: "Open tool switcher",
      closeSwitcherLabel: "Close tool switcher",
      loadingLabel: "Loading tool configuration...",
      emptyLabel: "No public image tools are available right now.",
      notificationLabel: "Notifications",
      profileLabel: "Profile",
      guestProfileLabel: "Sign in",
      sidebarBrandTitle: "AITOOL Studio",
      sidebarBrandSubtitle: "Unified image workspace",
      sidebarHomeLabel: "Home",
      sidebarAssetsLabel: "Assets",
      sidebarSettingsLabel: "Settings",
    },
    execution: {
      uploadRequiredError: "Upload an image before running the tool.",
      maskBuildError: "We could not build the erase mask. Please redraw the selection and try again.",
      fileReadError: "We could not read the file. Please choose another image.",
      inspectorTitle: "Parameters",
      inspectorDescription: "Configure upload, prompt and tool options here.",
      uploadLabel: "Upload",
      chooseFileLabel: "Choose file",
      fileNotSelectedLabel: "No file selected",
      uploadHint: "Click to replace the current image.",
      promptTitle: "Prompt",
      optionsTitle: "Options",
      maskTitle: "Mask",
      metricsTitle: "Execution metrics",
      originalLabel: "Original",
      resultLabel: "Result",
      resultReady: "Ready to run",
      resultWaiting: "Waiting",
      resultComplete: "Completed",
      uploadEmptyTitle: "Click or drag an image here",
      uploadEmptyDescription: "Supports JPG, PNG and WebP. After upload, the workspace will switch to comparison mode.",
      uploadAction: "Choose image",
      runningHint: "Running",
      resultEmptyTitle: "Run the tool to generate a result",
      resultEmptyDescription: "The processed output will appear here after execution.",
      toolMetaLabel: "Tool info",
      backgroundParameterTitle: "Background parameters",
      recognitionTypeLabel: "Recognition type",
      recognitionTypeGeneral: "General",
      edgeProcessingLabel: "Edge processing",
      edgeProcessingAuto: "Auto",
      featherStrengthLabel: "Feather strength",
      outputFormatLabel: "Output format",
      keepOriginalSizeLabel: "Keep original size",
      estimatedTimeLabel: "Estimated processing time",
      estimatedTimeValue: "Approx. 2-5s",
      outputCountLabel: (count) => `${count} output image${count > 1 ? "s" : ""}`,
    },
  },
  "zh-CN": {
    shell: {
      appTitle: "API开放平台",
      workspaceTitle: "AI Studio",
      workspaceDescription: "专业图片工作台",
      currentToolLabel: "当前工具",
      switcherLabel: "工具",
      openSwitcherLabel: "打开工具切换",
      closeSwitcherLabel: "关闭工具切换",
      loadingLabel: "正在加载工具配置...",
      emptyLabel: "当前没有可用的公开图片工具。",
      notificationLabel: "通知",
      profileLabel: "个人中心",
      guestProfileLabel: "登录",
      sidebarBrandTitle: "AITOOL Studio",
      sidebarBrandSubtitle: "统一图片工作台",
      sidebarHomeLabel: "首页",
      sidebarAssetsLabel: "素材",
      sidebarSettingsLabel: "设置",
    },
    execution: {
      uploadRequiredError: "请先上传图片后再执行。",
      maskBuildError: "消除范围生成失败，请重新框选后重试。",
      fileReadError: "图片读取失败，请重新选择文件。",
      inspectorTitle: "参数设置",
      inspectorDescription: "在这里统一调整上传、提示词和工具参数。",
      uploadLabel: "上传",
      chooseFileLabel: "选择文件",
      fileNotSelectedLabel: "未选择文件",
      uploadHint: "可随时替换当前图片。",
      promptTitle: "提示词",
      optionsTitle: "参数选项",
      maskTitle: "蒙版",
      metricsTitle: "执行指标",
      originalLabel: "原图",
      resultLabel: "处理结果",
      resultReady: "待执行",
      resultWaiting: "待生成",
      resultComplete: "处理完成",
      uploadEmptyTitle: "点击上传或拖拽图片到此处",
      uploadEmptyDescription: "支持 JPG、PNG、WebP 格式，最大 10MB。",
      uploadAction: "选择图片",
      runningHint: "处理中",
      resultEmptyTitle: "执行后将在这里显示结果",
      resultEmptyDescription: "上传图片并运行当前工具后，结果会显示在这里。",
      toolMetaLabel: "工具信息",
      backgroundParameterTitle: "参数设置",
      recognitionTypeLabel: "识别类型",
      recognitionTypeGeneral: "通用",
      edgeProcessingLabel: "边缘处理",
      edgeProcessingAuto: "自动",
      featherStrengthLabel: "羽化程度",
      outputFormatLabel: "输出格式",
      keepOriginalSizeLabel: "保持原始尺寸",
      estimatedTimeLabel: "预计处理时间",
      estimatedTimeValue: "约 2-5 秒",
      outputCountLabel: (count) => `${count} 张输出图片`,
    },
  },
  fr: {
    shell: {
      appTitle: "Plateforme API",
      workspaceTitle: "AI Studio",
      workspaceDescription: "Workspace image professionnel",
      currentToolLabel: "Outil",
      switcherLabel: "Outils",
      openSwitcherLabel: "Ouvrir le sélecteur d’outils",
      closeSwitcherLabel: "Fermer le sélecteur d’outils",
      loadingLabel: "Chargement de la configuration de l’outil...",
      emptyLabel: "Aucun outil image public n’est disponible actuellement.",
      notificationLabel: "Notifications",
      profileLabel: "Profil",
      guestProfileLabel: "Connexion",
      sidebarBrandTitle: "AITOOL Studio",
      sidebarBrandSubtitle: "Workspace image unifié",
      sidebarHomeLabel: "Accueil",
      sidebarAssetsLabel: "Ressources",
      sidebarSettingsLabel: "Paramètres",
    },
    execution: {
      uploadRequiredError: "Importez une image avant d’exécuter l’outil.",
      maskBuildError: "Impossible de générer le masque d’effacement. Redessinez la sélection puis réessayez.",
      fileReadError: "Impossible de lire le fichier. Choisissez une autre image.",
      inspectorTitle: "Paramètres",
      inspectorDescription: "Réglez ici l’import, le prompt et les options.",
      uploadLabel: "Importer",
      chooseFileLabel: "Choisir un fichier",
      fileNotSelectedLabel: "Aucun fichier",
      uploadHint: "Vous pouvez remplacer l’image à tout moment.",
      promptTitle: "Prompt",
      optionsTitle: "Options",
      maskTitle: "Masque",
      metricsTitle: "Métriques",
      originalLabel: "Original",
      resultLabel: "Résultat",
      resultReady: "Prêt",
      resultWaiting: "En attente",
      resultComplete: "Terminé",
      uploadEmptyTitle: "Cliquez ou glissez une image ici",
      uploadEmptyDescription: "Formats pris en charge : JPG, PNG, WebP.",
      uploadAction: "Choisir une image",
      runningHint: "Traitement",
      resultEmptyTitle: "Le résultat apparaîtra ici",
      resultEmptyDescription: "Lancez l’outil après import pour générer le résultat.",
      toolMetaLabel: "Infos outil",
      backgroundParameterTitle: "Paramètres de détourage",
      recognitionTypeLabel: "Type de détection",
      recognitionTypeGeneral: "Général",
      edgeProcessingLabel: "Traitement des bords",
      edgeProcessingAuto: "Automatique",
      featherStrengthLabel: "Adoucissement",
      outputFormatLabel: "Format de sortie",
      keepOriginalSizeLabel: "Conserver la taille d’origine",
      estimatedTimeLabel: "Temps estimé",
      estimatedTimeValue: "Environ 2-5 s",
      outputCountLabel: (count) => `${count} image${count > 1 ? "s" : ""} de sortie`,
    },
  },
  es: {
    shell: {
      appTitle: "Plataforma API",
      workspaceTitle: "AI Studio",
      workspaceDescription: "Workspace profesional de imagen",
      currentToolLabel: "Herramienta",
      switcherLabel: "Herramientas",
      openSwitcherLabel: "Abrir selector de herramientas",
      closeSwitcherLabel: "Cerrar selector de herramientas",
      loadingLabel: "Cargando configuración de la herramienta...",
      emptyLabel: "No hay herramientas públicas de imagen disponibles ahora.",
      notificationLabel: "Notificaciones",
      profileLabel: "Perfil",
      guestProfileLabel: "Iniciar sesión",
      sidebarBrandTitle: "AITOOL Studio",
      sidebarBrandSubtitle: "Workspace unificado de imagen",
      sidebarHomeLabel: "Inicio",
      sidebarAssetsLabel: "Recursos",
      sidebarSettingsLabel: "Ajustes",
    },
    execution: {
      uploadRequiredError: "Sube una imagen antes de ejecutar la herramienta.",
      maskBuildError: "No pudimos crear la máscara. Redibuja la selección e inténtalo de nuevo.",
      fileReadError: "No pudimos leer el archivo. Elige otra imagen.",
      inspectorTitle: "Parámetros",
      inspectorDescription: "Ajusta aquí la subida, el prompt y las opciones.",
      uploadLabel: "Subir",
      chooseFileLabel: "Elegir archivo",
      fileNotSelectedLabel: "Ningún archivo",
      uploadHint: "Puedes reemplazar la imagen en cualquier momento.",
      promptTitle: "Prompt",
      optionsTitle: "Opciones",
      maskTitle: "Máscara",
      metricsTitle: "Métricas",
      originalLabel: "Original",
      resultLabel: "Resultado",
      resultReady: "Listo",
      resultWaiting: "En espera",
      resultComplete: "Completado",
      uploadEmptyTitle: "Haz clic o arrastra una imagen aquí",
      uploadEmptyDescription: "Compatible con JPG, PNG y WebP.",
      uploadAction: "Elegir imagen",
      runningHint: "Procesando",
      resultEmptyTitle: "El resultado aparecerá aquí",
      resultEmptyDescription: "Ejecuta la herramienta para generar la salida.",
      toolMetaLabel: "Info de herramienta",
      backgroundParameterTitle: "Parámetros de recorte",
      recognitionTypeLabel: "Tipo de detección",
      recognitionTypeGeneral: "General",
      edgeProcessingLabel: "Procesamiento de borde",
      edgeProcessingAuto: "Automático",
      featherStrengthLabel: "Suavizado",
      outputFormatLabel: "Formato de salida",
      keepOriginalSizeLabel: "Mantener tamaño original",
      estimatedTimeLabel: "Tiempo estimado",
      estimatedTimeValue: "Aprox. 2-5 s",
      outputCountLabel: (count) => `${count} imagen${count > 1 ? "es" : ""} de salida`,
    },
  },
};

export function getWorkspaceCopy(locale: Locale): WorkspaceCopy {
  return workspaceCopyCatalog[locale];
}
