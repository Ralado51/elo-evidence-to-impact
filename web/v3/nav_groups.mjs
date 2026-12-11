// Abas da barra fixa do celular (≤ 720 px): cada aba agrupa uma ou mais seções do menu lateral.
// Só dados: quem monta a barra é section_nav.mjs. `labelKey` aponta para i18n_pt/i18n_en (chaves "tab.*").
const sec = (id, labelKey, label) => ({ id, labelKey, label });

export const THERAPIST_GROUPS = [
  { id: "patient", icon: "nav.patients", labelKey: "tab.th.patient", label: "Paciente", sections: [sec("sec-participant", "tab.th.patient", "Paciente")] },
  { id: "plan", icon: "nav.plan", labelKey: "tab.th.plan", label: "Plano", segKey: "tab.seg.plan", segLabel: "Plano", sections: [
    sec("sec-assessment", "tab.seg.assessment", "Avaliação"), sec("sec-goal", "tab.seg.goal", "Meta"), sec("sec-prescription", "tab.seg.prescription", "Prescrição")] },
  { id: "review", icon: "evidence.lookup", labelKey: "tab.th.review", label: "Revisão", segKey: "tab.seg.review", segLabel: "Revisão", sections: [
    sec("sec-facts", "tab.seg.facts", "Evidências"), sec("sec-publications", "tab.seg.publications", "Resumo")] },
  { id: "history", icon: "nav.history", labelKey: "tab.th.history", label: "Histórico", sections: [sec("sec-timeline", "tab.th.history", "Histórico")] },
  { id: "between", icon: "agent.orchestrator", labelKey: "tab.th.between", label: "Sessões", ariaKey: "tab.th.between_full", ariaLabel: "Entre sessões", href: "entre-sessoes.html", sections: [] },
];

export const PARTICIPANT_GROUPS = [
  { id: "plan", icon: "nav.plan", labelKey: "tab.pa.plan", label: "Plano", sections: [sec("sec-plan", "tab.pa.plan", "Plano")] },
  { id: "practice", icon: "patient.play", labelKey: "tab.pa.practice", label: "Praticar", sections: [sec("sec-session", "tab.pa.practice", "Praticar")] },
  { id: "report", icon: "nav.messages", labelKey: "tab.pa.report", label: "Relato", sections: [sec("sec-report", "tab.pa.report", "Relato")] },
  { id: "views", icon: "nav.progress", labelKey: "tab.pa.views", label: "Evolução", sections: [sec("sec-views", "tab.pa.views", "Evolução")] },
];

export const PAINEL_GROUPS = [
  { id: "patient", icon: "nav.patients", labelKey: "tab.pn.patient", label: "Paciente", sections: [sec("sec-paciente", "tab.pn.patient", "Paciente")] },
  { id: "summary", icon: "evidence.document", labelKey: "tab.pn.summary", label: "Resumo", sections: [sec("sec-resumo", "tab.pn.summary", "Resumo")] },
  { id: "progress", icon: "nav.progress", labelKey: "tab.pn.progress", label: "Evolução", sections: [sec("sec-evolucao", "tab.pn.progress", "Evolução")] },
  { id: "checker", icon: "safety.ok", labelKey: "tab.pn.checker", label: "Verificador", sections: [sec("sec-verificador", "tab.pn.checker", "Verificador")] },
  { id: "timeline", icon: "nav.history", labelKey: "tab.pn.timeline", label: "Cronologia", ariaKey: "tab.pn.timeline_full", ariaLabel: "Linha do tempo", sections: [sec("sec-linha-tempo", "tab.pn.timeline", "Cronologia")] },
];

export const ENTRE_GROUPS = [
  { id: "patients", icon: "nav.patients", labelKey: "tab.es.patients", label: "Pacientes", sections: [sec("sec-pacientes", "tab.es.patients", "Pacientes")] },
  { id: "today", icon: "nav.progress", labelKey: "tab.es.today", label: "Painel", sections: [sec("sec-hoje", "tab.es.today", "Painel")] },
  { id: "prep", icon: "agent.insight", labelKey: "tab.es.prep", label: "Preparo", ariaKey: "tab.es.prep_full", ariaLabel: "Preparo e síntese", sections: [sec("sec-sessao", "tab.es.prep", "Preparo")] },
  { id: "week", icon: "nav.history", labelKey: "tab.es.week", label: "Semana", ariaKey: "tab.es.week_full", ariaLabel: "Semana e alertas", sections: [sec("sec-semana", "tab.es.week", "Semana")] },
  { id: "agents", icon: "agent.orchestrator", labelKey: "tab.es.agents", label: "Agentes", sections: [sec("sec-agentes", "tab.es.agents", "Agentes")] },
  { id: "check", icon: "safety.ok", labelKey: "tab.es.check", label: "Conferir", ariaKey: "tab.es.check_full", ariaLabel: "Conferência", sections: [sec("sec-conferencia", "tab.es.check", "Conferir")] },
];
