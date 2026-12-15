import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { upload } from '@vercel/blob/client';
window.V = { jsPDF, autoTable, upload };
