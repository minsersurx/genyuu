(() => {
  const form = document.getElementById('document-form');
  if (!form) return;

  const typeSelect = document.getElementById('documentType');
  const note = document.getElementById('type-note');
  const result = document.getElementById('issue-result');
  const empty = document.getElementById('empty-preview');
  const photoInput = document.getElementById('applicant-photo');
  let photoObjectUrl = null;
  const docs = {
    identity: {title:'民籍身份证', description:'生成紫金云纹身份证正反两面。'},
    passport: {title:'护照／旅行文牒', description:'生成旅行册封面、个人资料页和两张玄幽景观签注页。'},
    visa: {title:'入境签注', description:'生成带玄都景观与入境记录的专页。'},
    residence: {title:'长居许可', description:'生成长期居留许可正反两面。'},
    register: {title:'居所登记', description:'生成带云纹边饰的居所登记页。'},
    permit: {title:'学业／事务凭照', description:'生成学业与事务凭照正反两面。'}
  };

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  const text = (data, key, fallback = '—') => String(data.get(key) ?? '').trim() || fallback;
  const dateText = (value) => {
    if (!value) return '—';
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('zh-CN', {year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
  };
  function secureSerial() {
    if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') {
      throw new Error('当前浏览器没有安全随机源，文书未签发。请使用现代浏览器并通过 HTTPS 或 localhost 打开。');
    }
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(5));
    return `玄籍·${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  }
  const field = (label, value) => `<div class="doc-field"><span class="doc-label">${escapeHtml(label)}</span><strong class="doc-value">${escapeHtml(value || '—')}</strong></div>`;
  const logo = () => '<span class="mini-crest"><img src="assets/logo-white.svg" alt=""></span>';
  const seal = (className = '') => `<img class="${className}" src="assets/imperial-seal-red.png" alt="玄幽帝国朱印">`;
  const serialField = (serial) => field('文牒编号 / DOCUMENT NO.', serial);
  const commonFields = (data) => [
    field('姓名 / FULL NAME', text(data, 'name')),
    field('身份类别 / STATUS', text(data, 'status')),
    field('性别 / SEX', text(data, 'gender')),
    field('出生纪日 / DATE OF BIRTH', dateText(text(data, 'birthDate', ''))),
    field('出生地 / PLACE OF BIRTH', text(data, 'birthPlace')),
    field('所居或到访地区 / REGION', text(data, 'region'))
  ].join('');
  const page = (id, classes, label, body) => `<article class="credential-page ${classes}" id="${id}" aria-label="${escapeHtml(label)}">${body}</article>`;

  function releasePortrait() {
    if (photoObjectUrl) URL.revokeObjectURL(photoObjectUrl);
    photoObjectUrl = null;
  }
  function createPortrait(file) {
    releasePortrait();
    if (!(file instanceof File) || file.size === 0) return null;
    if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('角色肖像仅支持 JPG、PNG 或 WebP 图片。');
    if (file.size > 4 * 1024 * 1024) throw new Error('角色肖像文件须小于或等于 4 MB。');
    photoObjectUrl = URL.createObjectURL(file);
    return photoObjectUrl;
  }
  const portraitMarkup = (url, className) => url
    ? `<img class="${escapeHtml(className)}" src="${escapeHtml(url)}" alt="角色肖像">`
    : `<div class="${escapeHtml(className)} portrait-placeholder" role="img" aria-label="未选择角色肖像">角色肖像</div>`;

  function identityPages(data, serial, photoUrl) {
    const front = page('document-page-1', 'id-card-page', '玄幽帝国民籍身份证正面', `
      <div class="id-card-frame" aria-hidden="true"></div>
      <div class="id-card-content">
        <header class="id-card-head">${logo()}<div class="id-head-copy"><small>GENYUU EMPIRE · CIVIL REGISTER</small><h2>玄幽帝国民籍身份证</h2><span class="english-title">RESIDENT IDENTITY CARD</span></div></header>
        <div class="id-card-body"><div class="id-fields">${commonFields(data)}</div><div class="id-photo-seal-stack"><div class="id-photo-frame">${portraitMarkup(photoUrl,'id-portrait-image')}</div><div class="id-seal-panel">${seal()}<span>玄幽帝国</span><span>神魔同辉</span></div></div></div>
        <footer class="id-card-footer"><strong>${escapeHtml(serial)}</strong><span>玄幽帝国民籍与出入境署</span><span>天统七年</span></footer>
      </div>`);
    const back = page('document-page-2', 'id-card-page id-card-back', '玄幽帝国民籍身份证背面', `
      <div class="id-card-frame" aria-hidden="true"></div><div class="back-ornament" aria-hidden="true"></div>
      ${seal('back-seal')}
      <div class="back-copy"><h2>民籍登记机关</h2><p>本卡记载玄幽帝国民籍与居所名册所载身份。</p><p>持有人：${escapeHtml(text(data, 'name'))}　所居地区：${escapeHtml(text(data, 'region'))}</p><div class="back-meta"><span>签发机关：玄幽帝国民籍与出入境署</span><span>天统七年 · ${escapeHtml(serial)}</span></div></div>`);
    return [{title:'身份证 · 正面', html:front}, {title:'身份证 · 背面', html:back}];
  }

  function passportCover() {
    return page('document-page-1', 'passport-page passport-cover', '玄幽帝国护照封面', `
      <div class="cover-clouds" aria-hidden="true"></div><div class="cover-content"><span class="cover-kicker">GENYUU EMPIRE</span>
        <div class="cover-emblem"><img src="assets/logo-white.svg" alt="玄幽帝国徽记"></div>
        <h2 class="cover-title-cn">玄幽帝国</h2><div class="cover-title-en">PASSPORT</div><div class="cover-subtitle">护照 · 旅行文牒</div>
        <div class="cover-bottom">神魔同辉 · 玄幽永存</div>
      </div>`);
  }
  function passportData(data, serial, photoUrl) {
    const fields = [
      field('姓名 / FULL NAME', text(data, 'name')),
      field('国籍 / NATIONALITY', '玄幽帝国'),
      field('性别 / SEX', text(data, 'gender')),
      field('出生纪日 / DATE OF BIRTH', dateText(text(data, 'birthDate', ''))),
      field('出生地 / PLACE OF BIRTH', text(data, 'birthPlace')),
      field('所居地区 / RESIDENCE', text(data, 'region')),
      field('身份类别 / STATUS', text(data, 'status')),
      serialField(serial),
      field('签发机关 / ISSUING AUTHORITY', '玄幽帝国民籍与出入境署'),
      field('有效期限 / VALIDITY', text(data, 'duration', '长期记载'))
    ].join('');
    return page('document-page-2', 'passport-page passport-data', '护照个人资料页', `
      <div class="folio-wash" aria-hidden="true"></div><div class="passport-data-content">
        <header class="passport-head"><div><small>GENYUU EMPIRE · PASSPORT</small><h2>个人资料</h2></div><span class="page-no">IDENTITY · 01</span></header>
        <div class="passport-data-layout"><div class="passport-fields">${fields}</div><div class="passport-emblem">${portraitMarkup(photoUrl,'passport-portrait')}<div class="passport-seal">${seal()}</div><span>玄幽帝国<br>民籍与出入境署</span></div></div>
        <p class="passport-note">持此文牒者，行旅顺遂。姓名与所记身份，依玄幽帝国民籍登记载明。</p>
        <footer class="passport-foot"><span>签发纪年 · 天统七年</span><span>PAGE 01</span></footer>
      </div>`);
  }
  function visaPage(data, serial, scenery, title, location, pageNo) {
    return page(`document-page-${pageNo + 2}`, 'passport-page visa-art-page', title, `
      <div class="folio-wash" aria-hidden="true"></div><div class="visa-page-content">
        <header class="visa-heading"><div><small>GENYUU EMPIRE · ENTRY RECORD</small><h2>${escapeHtml(title)}</h2></div><span class="visa-page-number">${String(pageNo).padStart(2,'0')}</span></header>
        <figure class="visa-landscape"><img src="${scenery}" alt="${escapeHtml(location)}景观"><figcaption>${escapeHtml(location)}</figcaption><div class="visa-stamp"><strong>准入</strong><span>ENTRY · GY</span></div></figure>
        <div class="visa-fields">${field('姓名 / HOLDER', text(data, 'name'))}${field('到访地区 / DESTINATION', text(data, 'region', location))}${field('行旅事由 / PURPOSE', text(data, 'purpose'))}${field('停留期限 / PERIOD', text(data, 'duration'))}${serialField(serial)}${field('签发纪年 / YEAR', '天统七年')}</div>
        <footer class="visa-bottom"><span>玄幽帝国民籍与出入境署</span><span>VISAS · ${String(pageNo).padStart(2,'0')}</span></footer>
      </div>`);
  }
  function visaStandalone(data, serial) {
    const html = visaPage(data, serial, 'assets/visa-xuandu-lotus-lake.webp', '入境签注', '玄都 · 云水城', 1);
    return [{title:'入境签注', html}];
  }
  function residencePages(data, serial) {
    const fields = [
      field('姓名 / FULL NAME', text(data, 'name')),
      field('身份类别 / STATUS', text(data, 'status')),
      field('居住地区 / RESIDENCE', text(data, 'region')),
      field('有效期限 / VALIDITY', text(data, 'duration')),
      serialField(serial),
      field('签发纪年 / YEAR', '天统七年')
    ].join('');
    const front = page('document-page-1', 'permit-card-page', '玄幽帝国长居许可正面', `<div class="permit-card-content"><header class="permit-card-header">${logo()}<div><small>GENYUU EMPIRE · RESIDENCE</small><h2>长居许可</h2></div></header><div class="permit-card-fields">${fields}</div><footer class="permit-card-footer"><span>玄幽帝国民籍与出入境署</span><span>RESIDENCE PERMIT</span>${seal()}</footer></div>`);
    const back = page('document-page-2', 'permit-card-page', '玄幽帝国长居许可背面', `<div class="permit-card-content"><header class="permit-card-header">${logo()}<div><small>GENYUU EMPIRE · RESIDENT RECORD</small><h2>居留登记</h2></div></header><div class="permit-card-fields">${field('持有人 / HOLDER', text(data, 'name'))}${field('所居地区 / REGION', text(data, 'region'))}${field('登记身份 / STATUS', text(data, 'status'))}${field('补充事由 / NOTE', text(data, 'note'))}${field('记录机关 / OFFICE', '玄幽帝国民籍与出入境署')}${field('记载纪年 / YEAR', '天统七年')}</div><footer class="permit-card-footer"><span>${escapeHtml(serial)}</span><span>神魔同辉 · 玄幽永存</span>${seal()}</footer></div>`);
    return [{title:'长居许可 · 正面', html:front}, {title:'长居许可 · 背面', html:back}];
  }
  function folioPage(data, serial, title, english, extraFields) {
    const fields = [
      field('姓名 / NAME', text(data, 'name')),
      field('身份类别 / STATUS', text(data, 'status')),
      field('出生纪日 / DATE OF BIRTH', dateText(text(data, 'birthDate', ''))),
      field('出生地 / PLACE OF BIRTH', text(data, 'birthPlace')),
      field('所居或到访地区 / REGION', text(data, 'region')),
      ...extraFields,
      serialField(serial)
    ].join('');
    const html = page('document-page-1', 'passport-page folio-certificate', title, `<div class="folio-wash" aria-hidden="true"></div><div class="folio-certificate-content"><header class="folio-title"><small>GENYUU EMPIRE · CIVIL REGISTER</small><h2>${escapeHtml(title)}</h2><small>${escapeHtml(english)}</small></header><div class="folio-fields">${fields}</div><div class="folio-stamp-row">${seal()}<p>玄幽帝国民籍与出入境署<br>天统七年 · ${escapeHtml(text(data, 'region'))}</p></div><footer class="folio-footer"><span>${escapeHtml(serial)}</span><span>神魔同辉 · 玄幽永存</span></footer></div>`);
    return [{title, html}];
  }
  function permitPages(data, serial) {
    const purpose = text(data, 'purpose', text(data, 'note'));
    const fields = [
      field('姓名 / NAME', text(data, 'name')),
      field('身份类别 / STATUS', text(data, 'status')),
      field('事务类别 / PURPOSE', purpose),
      field('办理地区 / REGION', text(data, 'region')),
      field('有效期限 / PERIOD', text(data, 'duration')),
      serialField(serial)
    ].join('');
    const front = page('document-page-1', 'permit-card-page', '玄幽帝国学业事务凭照正面', `<div class="permit-card-content"><header class="permit-card-header">${logo()}<div><small>GENYUU EMPIRE · STUDY & AFFAIRS</small><h2>学业／事务凭照</h2></div></header><div class="permit-card-fields">${fields}</div><footer class="permit-card-footer"><span>玄幽帝国民籍与出入境署</span><span>天统七年</span>${seal()}</footer></div>`);
    const back = page('document-page-2', 'permit-card-page', '玄幽帝国学业事务凭照背面', `<div class="permit-card-content"><header class="permit-card-header">${logo()}<div><small>GENYUU EMPIRE · RECORD</small><h2>事项登记</h2></div></header><div class="permit-card-fields">${field('持有人 / HOLDER', text(data, 'name'))}${field('申请事由 / PURPOSE', purpose)}${field('所办地区 / REGION', text(data, 'region'))}${field('出生地 / PLACE OF BIRTH', text(data, 'birthPlace'))}${field('签发机关 / OFFICE', '玄幽帝国民籍与出入境署')}${field('凭照编号 / RECORD NO.', serial)}</div><footer class="permit-card-footer"><span>天统七年 · 玄幽帝国</span><span>学业与事务往来</span>${seal()}</footer></div>`);
    return [{title:'学业／事务凭照 · 正面', html:front}, {title:'学业／事务凭照 · 背面', html:back}];
  }
  function buildPages(type, data, serial, photoUrl) {
    if (type === 'identity') return identityPages(data, serial, photoUrl);
    if (type === 'passport') return [
      {title:'护照 · 封面', html:passportCover()},
      {title:'护照 · 个人资料页', html:passportData(data, serial, photoUrl)},
      {title:'签注景观页 · 玄都', html:visaPage(data, serial, 'assets/visa-xuandu-lotus-lake.webp', '旅行签注', '玄都 · 云水城', 1)},
      {title:'签注景观页 · 云岭', html:visaPage(data, serial, 'assets/visa-yunling-pass.webp', '旅行签注', '云岭 · 雪关', 2)}
    ];
    if (type === 'visa') return visaStandalone(data, serial);
    if (type === 'residence') return residencePages(data, serial);
    if (type === 'register') return folioPage(data, serial, '居所登记簿', 'RESIDENCE REGISTRY', [field('登记事由 / PURPOSE', text(data, 'note'))]);
    if (type === 'permit') return permitPages(data, serial);
    return identityPages(data, serial);
  }
  function toggleConditionalFields() {
    const type = typeSelect.value;
    document.querySelectorAll('.conditional').forEach((block) => {
      block.hidden = !(block.dataset.for || '').split(/\s+/).includes(type);
    });
    if (photoInput?.closest('.conditional')?.hidden) {
      photoInput.value = '';
    }
    note.textContent = docs[type]?.description || '';
    const purposeLabel = document.getElementById('purpose-label');
    if (purposeLabel) purposeLabel.textContent = type === 'passport' ? '护照行旅事由' : '到访事由';
  }
  function pagePanel(item, index) {
    const pageId = `document-page-${index + 1}`;
    const pageHtml = item.html.replace(/id="document-page-\d+"/, `id="${pageId}"`);
    return `<section class="export-page-panel"><div class="export-page-heading"><span>${index + 1}</span><strong>${escapeHtml(item.title)}</strong></div><div class="page-preview">${pageHtml}</div><div class="page-actions"><button class="primary" type="button" data-action="download" data-target-id="${pageId}" data-file-page="${index + 1}">下载本页 PNG</button></div><p class="download-status" aria-live="polite"></p></section>`;
  }
  function clearOutput() {
    releasePortrait();
    form.reset();
    toggleConditionalFields();
    result.replaceChildren();
    result.hidden = true;
    empty.hidden = false;
    document.getElementById('applicant-name')?.focus();
  }
  async function imageReady(root) {
    if (document.fonts?.ready) await document.fonts.ready;
    const images = [...root.querySelectorAll('img')];
    await Promise.all(images.map((image) => {
      if (image.complete && image.naturalWidth > 0) return Promise.resolve();
      if (typeof image.decode === 'function') return image.decode().catch(() => undefined);
      return new Promise((resolve) => { image.addEventListener('load', resolve, {once:true}); image.addEventListener('error', resolve, {once:true}); });
    }));
  }
  async function downloadPage(button) {
    const panel = button.closest('.export-page-panel');
    const artboard = document.getElementById(button.dataset.targetId);
    const status = panel?.querySelector('.download-status');
    if (!artboard || typeof globalThis.html2canvas !== 'function') {
      if (status) status.textContent = '图像导出资源不可用，请刷新页面后重试。';
      return;
    }
    button.disabled = true;
    if (status) status.textContent = '正在本机生成图像…';
    try {
      await imageReady(artboard);
      const width = artboard.getBoundingClientRect().width;
      const scale = Math.min(3, Math.max(2, 1440 / Math.max(width, 1)));
      const canvas = await globalThis.html2canvas(artboard, {scale, backgroundColor:null, logging:false, useCORS:false, allowTaint:false, imageTimeout:15000});
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('浏览器未能生成 PNG。');
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `genyuu-${typeSelect.value}-${String(button.dataset.filePage).padStart(2,'0')}.png`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1200);
      if (status) status.textContent = 'PNG 已下载到本机。';
    } catch (error) {
      if (status) status.textContent = `图像导出失败：${error.message || '请稍后重试。'}`;
    } finally {
      button.disabled = false;
    }
  }

  typeSelect.addEventListener('change', toggleConditionalFields);
  window.addEventListener('pagehide', releasePortrait);
  toggleConditionalFields();
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    try {
      const data = new FormData(form);
      const type = String(data.get('documentType') || 'identity');
      const documentTypeInfo = docs[type] || docs.identity;
      const photoUrl = ['identity','passport'].includes(type) ? createPortrait(data.get('photo')) : (releasePortrait(), null);
      const serial = secureSerial();
      const pages = buildPages(type, data, serial, photoUrl);
      result.innerHTML = `<div class="issue-summary"><div class="issue-summary-copy"><strong>${escapeHtml(documentTypeInfo.title)}已生成 · 共 ${pages.length} 页</strong><p>文牒序号：${escapeHtml(serial)} · 仅本次浏览器生成</p></div><div class="issue-toolbar"><button type="button" data-action="print">打印／保存 PDF</button><button type="button" data-action="reset">清除资料</button></div></div><div class="document-page-list">${pages.map(pagePanel).join('')}</div>`;
      result.hidden = false;
      empty.hidden = true;
      result.querySelector('[data-action="print"]').addEventListener('click', () => window.print());
      result.querySelector('[data-action="reset"]').addEventListener('click', clearOutput);
      result.querySelectorAll('[data-action="download"]').forEach((button) => button.addEventListener('click', () => downloadPage(button)));
      result.scrollIntoView({behavior:'smooth',block:'nearest'});
    } catch (error) {
      result.innerHTML = `<div class="issue-error" role="alert">${escapeHtml(error.message || '文书未能生成。')}</div>`;
      result.hidden = false;
      empty.hidden = true;
    }
  });
})();
