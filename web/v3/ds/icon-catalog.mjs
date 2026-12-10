// Catálogo semântico de ícones do Elo (fonte única). Os desenhos vêm do Lucide
// (https://lucide.dev, licença ISC), versão fixada em tools/icons/package.json.
// Use sempre a CHAVE semântica nas telas (ex.: "agent.wearable"), nunca o nome do Lucide:
// assim trocar um desenho é mudar uma linha aqui, sem caçar telas.
// Depois de editar este arquivo: `cd tools/icons && npm run build` (regenera icons.data.mjs e ds-icons.css).
//
// Regras (styleguide › Iconografia):
// - decorativo por padrão (aria-hidden); com significado próprio, passe um rótulo;
// - no portal do paciente, ícone sempre com texto curto e alvo ≥ 48 px;
// - estado nunca só por cor: ícone + texto;
// - variação numérica (trend.*) descreve contagem, NUNCA melhora ou piora clínica.

export const CATEGORIES = {
  pillar: "Pilares do produto",
  nav: "Navegação",
  to: "Terapia ocupacional",
  evolution: "Evolução (descritiva)",
  device: "Dispositivos",
  patient: "Comunicação com o paciente",
  safety: "Segurança",
  agent: "Agentes",
  evidence: "Evidências",
  action: "Ações",
  status: "Estados",
};

// chave → [nome no Lucide, significado]
export const CATALOG = {
  // Pilares
  "pillar.proximity": ["HeartHandshake", "Proximidade entre terapeuta e paciente"],
  "pillar.evolution": ["ChartNoAxesCombined", "Acompanhar a evolução registrada"],
  "pillar.intelligence": ["Brain", "Inteligência terapêutica (apoio, não decisão)"],
  "pillar.safety": ["ShieldCheck", "Segurança e governança"],
  "pillar.autonomy": ["PersonStanding", "Autonomia do paciente"],
  "pillar.assistance": ["HandHelping", "Assistência e nível de ajuda"],

  // Navegação
  "nav.home": ["House", "Início"],
  "nav.patients": ["Users", "Pacientes"],
  "nav.calendar": ["CalendarDays", "Agenda"],
  "nav.plan": ["ClipboardList", "Plano de atividades"],
  "nav.progress": ["ChartNoAxesCombined", "Acompanhamento"],
  "nav.messages": ["MessageCircle", "Mensagens"],
  "nav.notifications": ["Bell", "Notificações"],
  "nav.profile": ["UserRound", "Perfil"],
  "nav.settings": ["Settings", "Configurações"],
  "nav.dashboard": ["LayoutDashboard", "Painel"],
  "nav.history": ["History", "Histórico"],
  "nav.help": ["CircleHelp", "Ajuda"],

  // Terapia ocupacional
  "to.hand": ["Hand", "Mão, abertura e fechamento"],
  "to.reach": ["MoveUpRight", "Alcance"],
  "to.repetition": ["Repeat", "Repetições"],
  "to.duration": ["Timer", "Duração"],
  "to.goal": ["Target", "Meta da atividade"],
  "to.eating": ["Utensils", "Alimentação"],
  "to.dressing": ["Shirt", "Vestir-se"],
  "to.bathing": ["Bath", "Banho"],
  "to.walking": ["Footprints", "Marcha"],
  "to.accessibility": ["Accessibility", "Acessibilidade"],
  "to.cognitive": ["Puzzle", "Atividade cognitiva"],
  "to.play": ["Gamepad2", "Atividade lúdica"],
  "to.clinical": ["Stethoscope", "Avaliação clínica (da terapeuta)"],
  "to.record": ["ClipboardPen", "Registro da terapeuta"],
  "to.assistance": ["HandHelping", "Ajuda recebida"],
  "to.seated": ["Armchair", "Atividade sentada"],
  "to.grip": ["Grip", "Preensão"],
  "to.measure": ["Ruler", "Medida"],

  // Evolução: sempre descritiva
  "evolution.line": ["ChartLine", "Série ao longo do tempo"],
  "evolution.bars": ["ChartColumn", "Comparação por período"],
  "trend.up": ["TrendingUp", "Contagem maior que no período anterior (não indica melhora)"],
  "trend.down": ["TrendingDown", "Contagem menor que no período anterior (não indica piora)"],
  "evolution.compare": ["ArrowLeftRight", "Comparação entre períodos"],
  "evolution.activity": ["Activity", "Atividade registrada"],
  "evolution.milestone": ["Milestone", "Marco do plano"],
  "evolution.flag": ["Flag", "Ponto de atenção marcado pela terapeuta"],
  "evolution.trophy": ["Trophy", "Meta combinada cumprida"],
  "evolution.day_done": ["CalendarCheck", "Dia com registro"],
  "evolution.reviewed": ["ClipboardCheck", "Revisado pela terapeuta"],

  // Dispositivos
  "device.watch": ["Watch", "Relógio"],
  "device.phone": ["Smartphone", "Celular"],
  "device.camera": ["Camera", "Câmera"],
  "device.camera_off": ["CameraOff", "Câmera desligada"],
  "device.video": ["Video", "Vídeo"],
  "device.mic": ["Mic", "Microfone"],
  "device.audio": ["Volume2", "Ouvir instrução em áudio"],
  "device.bluetooth": ["Bluetooth", "Bluetooth"],
  "device.online": ["Wifi", "Conectado"],
  "device.offline": ["WifiOff", "Sem conexão"],
  "device.heart_rate": ["HeartPulse", "Frequência cardíaca"],
  "device.tracking": ["ScanLine", "Detecção de movimento"],
  "device.sync": ["RefreshCw", "Sincronizar"],
  "device.battery": ["BatteryFull", "Bateria"],
  "device.monitor": ["Monitor", "Computador"],
  "device.scan": ["Scan", "Enquadrar"],

  // Comunicação com o paciente
  "patient.good": ["Smile", "Bem"],
  "patient.neutral": ["Meh", "Mais ou menos"],
  "patient.bad": ["Frown", "Mal"],
  "patient.energy": ["Zap", "Disposição"],
  "patient.tired": ["BatteryLow", "Cansaço"],
  "patient.help": ["HandHelping", "Precisei de ajuda"],
  "patient.hydration": ["GlassWater", "Hidratação"],
  "patient.yes": ["ThumbsUp", "Sim"],
  "patient.no": ["ThumbsDown", "Não"],
  "patient.play": ["Play", "Começar"],
  "patient.pause": ["Pause", "Pausar"],
  "patient.stop": ["Square", "Parar"],
  "patient.restart": ["RotateCcw", "Recomeçar"],
  "patient.done": ["CircleCheck", "Feito"],
  "patient.not_done": ["CircleX", "Não feito"],

  // Segurança
  "safety.ok": ["ShieldCheck", "Conferido pelo Safety Engine"],
  "safety.emergency": ["Siren", "Emergência"],
  "safety.warning": ["TriangleAlert", "Atenção"],
  "safety.alert": ["BellRing", "Alerta para a terapeuta"],
  "safety.call": ["PhoneCall", "Ligar"],
  "safety.location": ["MapPin", "Local"],
  "safety.blocked": ["ShieldAlert", "Bloqueado pela política"],
  "safety.private": ["LockKeyhole", "Protegido"],
  "safety.no_image": ["EyeOff", "Nenhuma imagem guardada"],
  "safety.consent": ["FileCheck", "Consentimento"],
  "safety.verified": ["UserCheck", "Identidade verificada"],
  "safety.time": ["Clock", "Prazo ou espera"],

  // Agentes
  "agent.wearable": ["Watch", "Wearable Agent"],
  "agent.movement": ["ScanLine", "Movement Agent"],
  "agent.progress": ["ChartNoAxesCombined", "Progress Agent"],
  "agent.insight": ["Brain", "Clinical Insight Agent"],
  "agent.companion": ["HeartHandshake", "Patient Companion"],
  "agent.safety": ["ShieldCheck", "Evidence & Safety Engine"],
  "agent.orchestrator": ["Workflow", "Orquestrador"],
  "agent.human": ["UserRoundCheck", "Decisão humana (terapeuta)"],

  // Evidências
  "evidence.reasoning": ["Brain", "Raciocínio do agente"],
  "evidence.ai_text": ["Sparkles", "Texto proposto por IA"],
  "evidence.document": ["FileText", "Documento"],
  "evidence.lookup": ["FileSearch", "Consultar evidência"],
  "evidence.identity": ["Fingerprint", "Origem rastreável"],
  "evidence.store": ["Database", "Registro armazenado"],
  "evidence.version": ["GitBranch", "Versão do método"],
  "evidence.checklist": ["ListChecks", "Lista de verificação"],
  "evidence.ref": ["Link", "Referência de evidência"],
  "evidence.confirmed": ["CheckCheck", "Confirmado"],
  "evidence.edited": ["FilePenLine", "Corrigido pela terapeuta"],
  "evidence.search": ["Search", "Buscar"],

  // Ações
  "action.add": ["Plus", "Adicionar"],
  "action.remove": ["Minus", "Diminuir um"],
  "action.edit": ["Pencil", "Editar"],
  "action.delete": ["Trash2", "Excluir"],
  "action.save": ["Save", "Salvar"],
  "action.confirm": ["Check", "Confirmar"],
  "action.close": ["X", "Fechar"],
  "action.back": ["ArrowLeft", "Voltar"],
  "action.next": ["ArrowRight", "Avançar"],
  "action.expand": ["ChevronDown", "Abrir"],
  "action.collapse": ["ChevronUp", "Fechar seção"],
  "action.download": ["Download", "Baixar"],
  "action.upload": ["Upload", "Enviar arquivo"],
  "action.filter": ["Filter", "Filtrar"],
  "action.search": ["Search", "Buscar"],
  "action.info": ["Info", "Informação"],
  "action.more": ["Ellipsis", "Mais opções"],
  "action.menu": ["Menu", "Menu"],
  "action.logout": ["LogOut", "Sair"],
  "action.login": ["LogIn", "Entrar"],
  "action.invite": ["KeyRound", "Convite com código de uso único"],
  "action.publish": ["Send", "Publicar ou enviar"],
  "action.copy": ["Copy", "Copiar"],
  "action.external": ["ExternalLink", "Abrir em nova aba"],
  "action.settings": ["Settings", "Controles"],

  // Estados (sempre com texto ao lado)
  "status.selected": ["Check", "Selecionado"],
  "status.success": ["CircleCheck", "Concluído"],
  "status.error": ["CircleX", "Erro"],
  "status.warning": ["TriangleAlert", "Atenção"],
  "status.info": ["Info", "Informação"],
  "status.pending": ["Clock", "Aguardando"],
  "status.rejected": ["X", "Rejeitado"],
  // direção da ajuda RELATADA (texto do relato; não é avaliação clínica)
  "report.less_help": ["ArrowDown", "Relatou menos ajuda"],
  "report.more_help": ["ArrowUp", "Relatou mais ajuda"],
  "report.same_help": ["Equal", "Relatou a mesma ajuda"],
};

// Ícones usados em pseudo-elementos CSS (máscara): viram variáveis --ds-icon-<chave com hífens>.
export const CSS_MASKS = [
  "status.selected", "status.success", "status.error", "status.pending", "status.rejected",
  "device.audio", "action.expand",
];

export const SIZES = { xs: 16, sm: 20, md: 24, lg: 32, xl: 48 };
