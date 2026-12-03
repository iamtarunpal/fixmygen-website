(function () {
	var btn = document.querySelector('.menu-toggle');
	var nav = document.getElementById('main-nav');
	if (btn && nav) {
		btn.addEventListener('click', function () {
			var open = nav.classList.toggle('open');
			btn.setAttribute('aria-expanded', open ? 'true' : 'false');
		});
		document.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
		});
		nav.addEventListener('click', function (e) {
			if (e.target.closest('a')) { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
		});
	}
	// "Get a quote" links pre-select that service in the enquiry form.
	document.addEventListener('click', function (e) {
		var a = e.target.closest && e.target.closest('[data-service]');
		if (!a) return;
		var sel = document.getElementById('fmg-service');
		if (!sel) return;
		for (var i = 0; i < sel.options.length; i++) {
			if (sel.options[i].text === a.getAttribute('data-service')) { sel.selectedIndex = i; break; }
		}
	});
})();

/* ---------- Spare parts: search, quantity and the WhatsApp parts list ---------- */
(function () {
	var KEY = 'fmgParts';
	function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
	function save(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} }
	var list = load();

	// Search on the catalogue page
	var search = document.getElementById('part-search');
	if (search) {
		search.addEventListener('input', function () {
			var q = search.value.trim().toLowerCase(), shown = 0;
			document.querySelectorAll('#part-grid .part-card').forEach(function (c) {
				var ok = !q || c.getAttribute('data-search').indexOf(q) > -1;
				c.hidden = !ok; if (ok) shown++;
			});
			var nm = document.getElementById('no-match'); if (nm) nm.hidden = shown > 0;
		});
	}

	// Quantity on a part page updates the WhatsApp order link
	var qty = document.getElementById('part-qty'), order = document.getElementById('part-order');
	function syncOrder() {
		if (!qty || !order) return;
		var n = Math.max(1, Math.min(999, parseInt(qty.value, 10) || 1)); qty.value = n;
		order.href = 'https://wa.me/' + order.getAttribute('data-wa') + '?text=' + encodeURIComponent(order.getAttribute('data-template').replace('{qty}', n));
	}
	document.querySelectorAll('[data-qty]').forEach(function (b) {
		b.addEventListener('click', function () { qty.value = (parseInt(qty.value, 10) || 1) + parseInt(b.getAttribute('data-qty'), 10); syncOrder(); });
	});
	if (qty) qty.addEventListener('change', syncOrder);

	// Parts list
	var bar = document.getElementById('parts-bar');
	if (!bar) return;
	var panel = document.getElementById('parts-panel'), items = document.getElementById('parts-items'), count = document.getElementById('parts-count'), toggle = bar.querySelector('.pb-toggle'), gen = document.getElementById('parts-gen');
	function render() {
		var total = list.reduce(function (s, i) { return s + i.qty; }, 0);
		bar.hidden = list.length === 0;
		document.body.classList.toggle('has-parts-bar', list.length > 0);
		count.textContent = total;
		items.innerHTML = '';
		list.forEach(function (i, idx) {
			var li = document.createElement('li');
			li.innerHTML = '<span class="pi-name"></span><span class="pi-qty"><button type="button" data-d="-1" aria-label="Less">−</button><b></b><button type="button" data-d="1" aria-label="More">+</button></span><button type="button" class="pi-del" aria-label="Remove">×</button>';
			li.querySelector('.pi-name').textContent = i.name + (i.no ? ' (' + i.no + ')' : '');
			li.querySelector('b').textContent = i.qty;
			li.querySelectorAll('[data-d]').forEach(function (b) { b.onclick = function () { i.qty = Math.max(1, i.qty + parseInt(b.getAttribute('data-d'), 10)); save(list); render(); }; });
			li.querySelector('.pi-del').onclick = function () { list.splice(idx, 1); save(list); render(); };
			items.appendChild(li);
		});
	}
	document.addEventListener('click', function (e) {
		var add = e.target.closest && e.target.closest('[data-part-add]');
		if (!add) return;
		var p = JSON.parse(add.getAttribute('data-part-add'));
		var n = (add.closest('.part-info') && qty) ? (parseInt(qty.value, 10) || 1) : 1;
		var found = list.filter(function (i) { return i.id === p.id; })[0];
		if (found) found.qty += n; else list.push({ id: p.id, name: p.name, no: p.no, qty: n });
		save(list); render();
		var label = add.querySelector('span'); if (label) { var old = label.textContent; label.textContent = 'Added ✓'; setTimeout(function () { label.textContent = old; }, 1400); }
	});
	toggle.addEventListener('click', function () { var open = panel.hidden; panel.hidden = !open; toggle.setAttribute('aria-expanded', open ? 'true' : 'false'); });
	bar.querySelector('[data-parts-clear]').addEventListener('click', function () { list = []; save(list); panel.hidden = true; render(); });
	bar.querySelector('[data-parts-send]').addEventListener('click', function () {
		var lines = ['Hello FixMyGen, I need these spare parts:'];
		list.forEach(function (i, k) { lines.push((k + 1) + '. ' + i.name + (i.no ? ' (' + i.no + ')' : '') + ' x ' + i.qty); });
		lines.push('Generator: ' + (gen && gen.value.trim() ? gen.value.trim() : '(make, model, kVA)'));
		window.open('https://wa.me/' + bar.getAttribute('data-wa') + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
	});
	render();
})();
