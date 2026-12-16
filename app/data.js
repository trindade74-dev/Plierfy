// Dados de referência. CONFERIR com a sua cópia da NBR 5410 (ABNT) antes de usar em obra.
window.DATA={
 versao:"0.3.1",
 limQueda:4, // % máx. em circuito terminal (NBR 5410, 6.2.7)
 breakers:[6,10,16,20,25,32,40,50,63,70,80,100,125],
 // Margem sobre Ib para carga contínua (chuveiro, wallbox, ar-cond., motor).
 // NBR 5410 pede só Ib <= In <= Iz; a margem evita disjuntor trabalhando no limite.
 margemCont:1.05,
 presets:[
  {n:"Chuveiro 4600 W",p:4600,fp:1,min:2.5,mol:true,v:220,poles:2,cont:true,excl:true},
  {n:"Chuveiro 5500 W",p:5500,fp:1,min:2.5,mol:true,v:220,poles:2,cont:true,excl:true},
  {n:"Chuveiro 6800 W",p:6800,fp:1,min:2.5,mol:true,v:220,poles:2,cont:true,excl:true},
  {n:"Chuveiro 7500 W",p:7500,fp:1,min:2.5,mol:true,v:220,poles:2,cont:true,excl:true},
  {n:"Chuveiro 8000 W",p:8000,fp:1,min:2.5,mol:true,v:220,poles:2,cont:true,excl:true},
  {n:"Torneira elétrica",p:4500,fp:1,min:2.5,mol:true,v:220,poles:2,cont:true,excl:true},
  {n:"Ar-cond. 9.000 BTU",p:1000,fp:0.85,min:2.5,mol:false,v:220,poles:2,cont:true,minIn:10},
  {n:"Ar-cond. 12.000 BTU",p:1400,fp:0.85,min:2.5,mol:false,v:220,poles:2,cont:true,minIn:10},
  {n:"Ar-cond. 18.000 BTU",p:2100,fp:0.85,min:2.5,mol:false,v:220,poles:2,cont:true,minIn:10},
  {n:"Ar-cond. 24.000 BTU",p:2800,fp:0.85,min:2.5,mol:false,v:220,poles:2,cont:true,minIn:20},
  {n:"Forno elétrico",p:2500,fp:1,min:2.5,mol:false,v:220,poles:2,cont:true},
  {n:"Micro-ondas",p:1500,fp:0.9,min:2.5,mol:false,v:127,poles:1},
  {n:"Máq. de lavar",p:1000,fp:0.9,min:2.5,mol:true,v:127,poles:1},
  {n:"Geladeira",p:300,fp:0.8,min:2.5,mol:false,v:127,poles:1,minIn:10},
  {n:"Iluminação",p:600,fp:1,min:1.5,mol:false,v:127,poles:1},
  {n:"Tomadas (TUG)",p:2200,fp:0.9,min:2.5,mol:false,v:127,poles:1},
  {n:"Wallbox 7,4 kW",p:7400,fp:1,min:2.5,mol:false,v:220,poles:2,cont:true,excl:true,ev:true},
  {n:"Wallbox 11 kW",p:11000,fp:1,min:2.5,mol:false,v:220,poles:3,cont:true,excl:true,ev:true},
  {n:"Bomba 1 cv",p:750,fp:0.8,min:2.5,mol:false,v:220,poles:2,cont:true,minIn:10}
 ],

 fontes:[
  {t:"Capacidade de condução de corrente",d:"Tabela 36 da NBR 5410 completa: PVC e EPR/XLPE, cobre e alumínio, métodos A1 a D e E/F/G, de 0,5 a 1000 mm². Conferida contra o guia de baixa tensão da Prysmian (Rev. 9)."},
  {t:"Fatores de correção",d:"Agrupamento por cinco disposições (feixe, parede, teto, bandeja perfurada, leito), até 20 circuitos. Temperatura separada para ar (ref. 30 °C) e solo (ref. 20 °C), PVC e EPR."},
  {t:"Queda de tensão",d:"Resistência CC a 20 °C (IEC 60228 / NBR NM 280) corrigida para a temperatura de operação, mais efeito pelicular e de proximidade e reatância indutiva pela GMD, conforme o guia Prysmian. A distância entre eixos, quando em branco, assume os condutores encostados."},
  {t:"Padrão Neoenergia Brasília",d:"DIS-NOR-030 REV 05 e NDB-PTC-003. Categorias de atendimento abaixo, conferir na norma vigente."},
  {t:"NR-10",d:"Resumo próprio do procedimento de desenergização (item 10.5). Texto oficial no site do Ministério do Trabalho."},
  {t:"Aviso",d:"A NBR 5410 é protegida pela ABNT e não tem repositório aberto. Os valores do app são para consulta rápida; a responsabilidade técnica é de quem executa."}
 ],
 categorias:[
  {c:"M2",d:"Monofásico, disjuntor 40 A"},{c:"M3",d:"Monofásico, disjuntor 63 A"},
  {c:"T6",d:"Trifásico, disjuntor 32 A"},{c:"T7",d:"Trifásico, disjuntor 40 A"},{c:"T8",d:"Trifásico, disjuntor 50 A"}
 ],
 nbr:[
  {t:"Queda de tensão",d:"Máximo de 4% entre origem e ponto de utilização em circuitos terminais (o app usa 4%)."},
  {t:"Seção mínima (cobre)",d:"1,5 mm² iluminação; 2,5 mm² tomadas e demais circuitos de força."},
  {t:"Cores dos condutores",d:"Neutro: azul-claro. PE: verde ou verde-amarelo. Fases: demais cores. No seu padrão: R preto, S vermelho, T branco."},
  {t:"DR 30 mA",d:"Obrigatório em banheiros, cozinhas, áreas de serviço, áreas externas, tomadas em áreas molhadas e circuitos de equipamentos em locais molhados."},
  {t:"DPS",d:"Proteção contra surtos exigida conforme alimentação (linha aérea) e nível de risco; avaliar na seção 6.3.5."},
  {t:"Disjuntor × cabo",d:"Ib ≤ In ≤ Iz. Aqui Iz já leva os fatores de agrupamento e temperatura."}
 ],
 nr10:[
  "Seccionamento (desligar o circuito)",
  "Impedimento de reenergização (travar e etiquetar)",
  "Constatação da ausência de tensão (testador adequado)",
  "Instalação de aterramento temporário com equipotencialização",
  "Proteção dos elementos energizados na zona controlada",
  "Instalação da sinalização de impedimento de reenergização",
  "Curso básico NR-10 em dia e reciclagem a cada 2 anos",
  "EPIs e ferramentas isoladas verificados"
 ]
};
