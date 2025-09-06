import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { NotificacaoService, NotificacaoPayload, NotificacaoStatus } from '../services/notificacao.service';
import { v4 as uuid } from 'uuid';

interface NotificacaoExibida {
  mensagemId: string;
  conteudoMensagem: string;
  status: string;
  finalizada: boolean;
}

@Component({
  selector: 'app-notificacao',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule],
  templateUrl: './notificacao.component.html',
  styleUrls: ['./notificacao.component.css']
})
export class NotificacaoComponent implements OnInit {
  conteudoMensagem = '';
  notificacoes: NotificacaoExibida[] = [];

  constructor(private service: NotificacaoService) {}

  ngOnInit() {
    setInterval(() => this.atualizarStatus(), 3000);
  }

  enviar() {
    if (!this.conteudoMensagem.trim()) return;

    const mensagemId = uuid();
    const payload: NotificacaoPayload = { mensagemId, conteudoMensagem: this.conteudoMensagem };

    this.notificacoes.push({ 
      mensagemId, 
      conteudoMensagem: this.conteudoMensagem, 
      status: 'AGUARDANDO PROCESSAMENTO',
      finalizada: false
    });

    this.service.enviarNotificacao(payload).subscribe({
      next: () => this.conteudoMensagem = '',
      error: err => console.error('Erro ao enviar notificação', err)
    });
  }

  atualizarStatus() {
    const notificacoesAtivas = this.notificacoes.filter(notif => {
      return !notif.finalizada && !this.ehStatusFinal(notif.status);
    });
    
    if (notificacoesAtivas.length === 0) {
      return;
    }
    
    notificacoesAtivas.forEach(notif => {
      this.service.getStatus(notif.mensagemId).subscribe({
        next: (statusResp) => {
          if (statusResp?.status) {
            notif.status = statusResp.status;
            
            if (this.ehStatusFinal(statusResp.status)) {
              notif.finalizada = true;
            }
          }
        },
        error: (err) => {
          console.error(`Erro ao buscar status de ${notif.mensagemId}:`, err);
        }
      });
    });
  }

  private ehStatusFinal(status: string): boolean {
    return status === 'PROCESSADO_SUCESSO' || status === 'FALHA_PROCESSAMENTO';
  }

  trackByMensagemId(index: number, notif: NotificacaoExibida): string {
    return notif.mensagemId;
  }

}
