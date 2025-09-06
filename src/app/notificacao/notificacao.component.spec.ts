import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { NotificacaoComponent } from './notificacao.component';
import { NotificacaoService } from '../services/notificacao.service';

describe('NotificacaoComponent', () => {
  let component: NotificacaoComponent;
  let fixture: ComponentFixture<NotificacaoComponent>;
  let service: NotificacaoService;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotificacaoComponent, HttpClientTestingModule],
      providers: [NotificacaoService]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NotificacaoComponent);
    component = fixture.componentInstance;
    service = TestBed.inject(NotificacaoService);
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Geração do mensagemId', () => {
    it('should generate unique mensagemId for each notification', () => {
      component.conteudoMensagem = 'Teste 1';
      component.enviar();
      
      const req1 = httpMock.expectOne('http://localhost:3000/api/notificar');
      req1.flush({});
      
      component.conteudoMensagem = 'Teste 2';
      component.enviar();

      const req2 = httpMock.expectOne('http://localhost:3000/api/notificar');
      req2.flush({});

      expect(component.notificacoes.length).toBe(2);
      expect(component.notificacoes[0].mensagemId).toBeDefined();
      expect(component.notificacoes[1].mensagemId).toBeDefined();
      expect(component.notificacoes[0].mensagemId).not.toBe(component.notificacoes[1].mensagemId);
    });
  });

  describe('Envio de notificação', () => {
    it('should send POST request when enviar is called', () => {
      component.conteudoMensagem = 'Mensagem de teste';
      component.enviar();

      const req = httpMock.expectOne('http://localhost:3000/api/notificar');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({
        mensagemId: component.notificacoes[0].mensagemId,
        conteudoMensagem: 'Mensagem de teste'
      });

      req.flush({});
    });

    it('should not send request when conteudoMensagem is empty', () => {
      component.conteudoMensagem = '';
      component.enviar();

      httpMock.expectNone('http://localhost:3000/api/notificar');
      expect(component.notificacoes.length).toBe(0);
    });

    it('should not send request when conteudoMensagem is only whitespace', () => {
      component.conteudoMensagem = '   ';
      component.enviar();

      httpMock.expectNone('http://localhost:3000/api/notificar');
      expect(component.notificacoes.length).toBe(0);
    });
  });

  describe('Adição inicial da notificação', () => {
    it('should add notification to list with AGUARDANDO PROCESSAMENTO status', () => {
      component.conteudoMensagem = 'Mensagem de teste';
      component.enviar();

      const req = httpMock.expectOne('http://localhost:3000/api/notificar');
      req.flush({});

      expect(component.notificacoes.length).toBe(1);
      expect(component.notificacoes[0].conteudoMensagem).toBe('Mensagem de teste');
      expect(component.notificacoes[0].status).toBe('AGUARDANDO PROCESSAMENTO');
      expect(component.notificacoes[0].finalizada).toBe(false);
    });

    it('should clear conteudoMensagem after successful send', () => {
      component.conteudoMensagem = 'Mensagem de teste';
      component.enviar();

      const req = httpMock.expectOne('http://localhost:3000/api/notificar');
      req.flush({});

      expect(component.conteudoMensagem).toBe('');
    });
  });

  describe('Atualização de status via polling', () => {
    it('should update notification status when polling receives response', () => {
      component.conteudoMensagem = 'Mensagem de teste';
      component.enviar();

      const sendReq = httpMock.expectOne('http://localhost:3000/api/notificar');
      sendReq.flush({});

      component['atualizarStatus']();

      const statusReq = httpMock.expectOne(`http://localhost:3000/api/notificar/status/${component.notificacoes[0].mensagemId}`);
      statusReq.flush({ status: 'PROCESSANDO' });

      expect(component.notificacoes[0].status).toBe('PROCESSANDO');
      expect(component.notificacoes[0].finalizada).toBe(false);
    });

    it('should mark notification as finalized when status is PROCESSADO_SUCESSO', () => {
      component.conteudoMensagem = 'Mensagem de teste';
      component.enviar();

      const sendReq = httpMock.expectOne('http://localhost:3000/api/notificar');
      sendReq.flush({});

      component['atualizarStatus']();

      const statusReq = httpMock.expectOne(`http://localhost:3000/api/notificar/status/${component.notificacoes[0].mensagemId}`);
      statusReq.flush({ status: 'PROCESSADO_SUCESSO' });

      expect(component.notificacoes[0].status).toBe('PROCESSADO_SUCESSO');
      expect(component.notificacoes[0].finalizada).toBe(true);
    });

    it('should mark notification as finalized when status is FALHA_PROCESSAMENTO', () => {
      component.conteudoMensagem = 'Mensagem de teste';
      component.enviar();

      const sendReq = httpMock.expectOne('http://localhost:3000/api/notificar');
      sendReq.flush({});

      component['atualizarStatus']();

      const statusReq = httpMock.expectOne(`http://localhost:3000/api/notificar/status/${component.notificacoes[0].mensagemId}`);
      statusReq.flush({ status: 'FALHA_PROCESSAMENTO' });

      expect(component.notificacoes[0].status).toBe('FALHA_PROCESSAMENTO');
      expect(component.notificacoes[0].finalizada).toBe(true);
    });

    it('should not poll finalized notifications', () => {
      component.conteudoMensagem = 'Mensagem de teste';
      component.enviar();

      const sendReq = httpMock.expectOne('http://localhost:3000/api/notificar');
      sendReq.flush({});

      component.notificacoes[0].status = 'PROCESSADO_SUCESSO';
      component.notificacoes[0].finalizada = true;

      component['atualizarStatus']();

      httpMock.expectNone(`http://localhost:3000/api/notificar/status/${component.notificacoes[0].mensagemId}`);
      expect(component.notificacoes[0].finalizada).toBe(true);
    });
  });

  describe('ehStatusFinal method', () => {
    it('should return true for PROCESSADO_SUCESSO', () => {
      expect(component['ehStatusFinal']('PROCESSADO_SUCESSO')).toBe(true);
    });

    it('should return true for FALHA_PROCESSAMENTO', () => {
      expect(component['ehStatusFinal']('FALHA_PROCESSAMENTO')).toBe(true);
    });

    it('should return false for AGUARDANDO PROCESSAMENTO', () => {
      expect(component['ehStatusFinal']('AGUARDANDO PROCESSAMENTO')).toBe(false);
    });

    it('should return false for PROCESSANDO', () => {
      expect(component['ehStatusFinal']('PROCESSANDO')).toBe(false);
    });
  });

  describe('Error handling', () => {
    it('should handle send notification error', () => {
      spyOn(console, 'error');
      component.conteudoMensagem = 'Mensagem de teste';
      component.enviar();

      const req = httpMock.expectOne('http://localhost:3000/api/notificar');
      req.flush('Error', { status: 500, statusText: 'Internal Server Error' });

      expect(console.error).toHaveBeenCalled();
    });

    it('should handle status check error', () => {
      spyOn(console, 'error');
      component.conteudoMensagem = 'Mensagem de teste';
      component.enviar();

      const sendReq = httpMock.expectOne('http://localhost:3000/api/notificar');
      sendReq.flush({});

      component['atualizarStatus']();

      const statusReq = httpMock.expectOne(`http://localhost:3000/api/notificar/status/${component.notificacoes[0].mensagemId}`);
      statusReq.flush('Error', { status: 500, statusText: 'Internal Server Error' });

      expect(console.error).toHaveBeenCalled();
    });
  });
});
