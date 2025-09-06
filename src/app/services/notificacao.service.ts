import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface NotificacaoPayload {
  mensagemId: string;
  conteudoMensagem: string;
}

export interface NotificacaoStatus {
  mensagemId: string;
  status: string;
}

@Injectable({ providedIn: 'root' })
export class NotificacaoService {
  private baseUrl = 'http://localhost:3000/api/notificar';

  constructor(private http: HttpClient) {}

  enviarNotificacao(payload: NotificacaoPayload): Observable<any> {
    return this.http.post<any>(this.baseUrl, payload);
  }

  getStatus(mensagemId: string): Observable<NotificacaoStatus> {
    return this.http.get<NotificacaoStatus>(`${this.baseUrl}/status/${mensagemId}`);
  }
}
