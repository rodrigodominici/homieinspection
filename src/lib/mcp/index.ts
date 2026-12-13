import { auth, defineMcp } from '@lovable.dev/mcp-js';
import listInspectionsTool from './tools/list-inspections';
import getInspectionDetailTool from './tools/get-inspection-detail';
import diagnoseInspectionSupportTool from './tools/diagnose-inspection-support';
import listWorkOrdersTool from './tools/list-work-orders';
import searchHelpArticlesTool from './tools/search-help-articles';

// Vite inlines the stable ref; the published SUPABASE_URL may be a proxy.
const projectRef = import.meta.env['VITE_SUPABASE_PROJECT_ID'] ?? 'project-ref-unset';

export default defineMcp({
  name: 'homie-inspection',
  title: 'Homie Inspection',
  version: '1.0.0',
  instructions:
    'Servidor MCP de solo lectura para Homie Inspection. Permite consultar inspecciones, cotizaciones, órdenes de trabajo/garantías, diagnosticar casos de soporte (eventos de entrada, logs de HubSpot y Rent Manager) y revisar las definiciones del Centro de ayuda respetando los permisos del usuario autenticado.',
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: 'authenticated',
  }),
  tools: [
    listInspectionsTool,
    getInspectionDetailTool,
    diagnoseInspectionSupportTool,
    listWorkOrdersTool,
    searchHelpArticlesTool,
  ],
});