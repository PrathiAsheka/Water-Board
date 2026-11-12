window.Pages = window.Pages || {};
(function () {
  'use strict';
  var esc = UI.esc;

  function catOptions(selected) {
    return Store.categories().map(function (c) { return '<option' + (c === selected ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('');
  }

  /* ================= Books list ================= */
  Pages.books = {
    title: 'Books',
    render: function (ctx) {
      var q = ctx.query.get('q') || '';
      return UI.pageHead('book', 'Books Management', 'Search, add and maintain the library catalogue') +
        '<div class="toolbar">' +
        '<label class="search-box">' + icon('search') + '<span class="sr-only">Search books</span><input id="bq" type="search" placeholder="Search Book by Name, Author or ID..." value="' + esc(q) + '"></label>' +
        '<label class="select-box">' + icon('grid') + '<span class="sr-only">Category</span><select id="bcat"><option value="">All Categories</option>' + catOptions() + '</select></label>' +
        '<label class="select-box">' + icon('checkCircle') + '<span class="sr-only">Status</span><select id="bstatus"><option value="">All Status</option><option value="available">Available</option><option value="limited">Limited</option><option value="out">Out of Stock</option></select></label>' +
        '<span class="toolbar-sep"></span>' +
        '<button class="btn btn-blue" id="bimport" type="button">' + icon('sheet') + 'Import Excel</button><input type="file" id="bfile" accept=".csv,text/csv" hidden>' +
        '<button class="btn btn-green" id="bexport" type="button">' + icon('sheet') + 'Export Excel</button>' +
        '<a class="btn btn-navy" href="#/books/new">' + icon('plus') + 'Add New Book</a>' +
        '</div>' +
        '<section class="panel"><div class="table-wrap"><table class="table"><thead><tr>' +
        '<th>Book Cover</th><th>Book ID</th><th>Book Name</th><th>Author</th><th>Category</th><th>Shelf</th><th class="num">Quantity</th><th class="num">Available<br>Copies</th><th>Status</th><th class="num">Actions</th>' +
        '</tr></thead><tbody id="btbody"></tbody></table></div>' +
        '<div class="table-foot"><span id="binfo"></span><div id="bpager"></div></div></section>';
    },
    mount: function (root) {
      var page = 1, per = 8;
      var $ = function (s) { return root.querySelector(s); };

      function filtered() {
        var q = $('#bq').value.trim().toLowerCase(), c = $('#bcat').value, st = $('#bstatus').value;
        return Store.state.books.filter(function (b) {
          return (!q || [b.id, b.name, b.author, b.isbn, b.publisher].some(function (v) { return String(v).toLowerCase().indexOf(q) >= 0; })) &&
            (!c || b.category === c) && (!st || Store.bookStatus(b) === st);
        });
      }
      function row(b) {
        var avail = Store.available(b);
        return '<tr><td>' + UI.cover(b, 'sm') + '</td><td class="nowrap strong">' + esc(b.id) + '</td><td>' + esc(b.name) + '</td><td>' + esc(b.author) + '</td>' +
          '<td>' + esc(b.category) + '</td><td class="nowrap">' + esc(b.shelf) + '</td><td class="num">' + b.qty + '</td><td class="num">' + avail + '</td>' +
          '<td>' + UI.bookStatusBadge(Store.bookStatus(b)) + '</td>' +
          '<td class="num"><span class="acts"><button class="act act-view" data-view="' + esc(b.id) + '" aria-label="View ' + esc(b.name) + '" title="View">' + icon('eye') + '</button>' +
          '<a class="act act-edit" href="#/books/edit/' + encodeURIComponent(b.id) + '" aria-label="Edit ' + esc(b.name) + '" title="Edit">' + icon('editForm') + '</a>' +
          '<button class="act act-del" data-del="' + esc(b.id) + '" aria-label="Delete ' + esc(b.name) + '" title="Delete">' + icon('trash') + '</button></span></td></tr>';
      }
      function draw() {
        var list = filtered(), pages = Math.max(1, Math.ceil(list.length / per));
        if (page > pages) page = pages;
        var slice = list.slice((page - 1) * per, page * per);
        $('#btbody').innerHTML = slice.length ? slice.map(row).join('') : '<tr><td colspan="10">' + UI.empty('book', 'No books match your search or filters.') + '</td></tr>';
        $('#binfo').textContent = list.length ? 'Showing ' + ((page - 1) * per + 1) + ' to ' + Math.min(page * per, list.length) + ' of ' + list.length + ' books' : 'No books found';
        $('#bpager').innerHTML = UI.pager(pages, page);
      }

      $('#bq').addEventListener('input', function () { page = 1; draw(); });
      $('#bcat').addEventListener('change', function () { page = 1; draw(); });
      $('#bstatus').addEventListener('change', function () { page = 1; draw(); });
      root.addEventListener('click', function (e) {
        var p = e.target.closest('[data-page]');
        if (p && !p.disabled) { page = +p.dataset.page; draw(); return; }
        var v = e.target.closest('[data-view]');
        if (v) { Pages.books.view(v.dataset.view, draw); return; }
        var d = e.target.closest('[data-del]');
        if (d) {
          var b = Store.book(d.dataset.del);
          UI.confirm({ title: 'Delete book', danger: true, ok: 'Delete', message: 'Delete "' + b.name + '" (' + b.id + ') from the catalogue? This cannot be undone.' }).then(function (ok) {
            if (!ok) return;
            try { Store.deleteBook(b.id); UI.toast('Book deleted.'); draw(); } catch (err) { UI.toast(err.message, 'danger'); }
          });
        }
      });

      $('#bexport').addEventListener('click', function () {
        var rows = [['Book ID', 'Book Name', 'Author', 'Publisher', 'ISBN', 'Category', 'Shelf', 'Quantity', 'Available Copies', 'Status', 'Description']];
        filtered().forEach(function (b) {
          var st = Store.bookStatus(b);
          rows.push([b.id, b.name, b.author, b.publisher, b.isbn, b.category, b.shelf, b.qty, Store.available(b), st === 'out' ? 'Out of Stock' : st[0].toUpperCase() + st.slice(1), b.desc]);
        });
        UI.downloadCSV('nwsdb-books', rows);
        UI.toast('Exported ' + (rows.length - 1) + ' books. The file opens in Excel.');
      });

      $('#bimport').addEventListener('click', function () {
        UI.modal({
          title: 'Import books', icon: 'sheet',
          body: '<p class="confirm-text">Choose a CSV file saved from Excel (<em>File → Save As → CSV</em>). The first row must contain these column headings:</p>' +
            '<p><code>Book ID, Book Name, Author, Publisher, ISBN, Category, Shelf, Quantity, Description</code></p>' +
            '<p class="field-hint">Rows with an existing Book ID update that book. Rows without a Book ID are added with a new ID. Tip: use <strong>Export Excel</strong> to get a ready-made template.</p>',
          footer: '<button class="btn btn-outline" data-close>Cancel</button><button class="btn btn-blue" data-choose>' + icon('upload') + 'Choose file</button>'
        }).el.querySelector('[data-choose]').addEventListener('click', function () {
          this.closest('.modal-backdrop').querySelector('.modal-close').click();
          $('#bfile').click();
        });
      });
      $('#bfile').addEventListener('change', function () {
        var f = this.files[0]; this.value = '';
        if (!f) return;
        UI.readText(f).then(function (text) {
          var res = importBooks(UI.parseCSV(text));
          draw();
          UI.toast('Import finished: ' + res.added + ' added, ' + res.updated + ' updated' + (res.skipped ? ', ' + res.skipped + ' skipped' : '') + '.', res.skipped ? 'info' : 'success');
        }).catch(function (err) { UI.toast(err.message || 'Could not read that file.', 'danger'); });
      });

      draw();
    },

    view: function (id, onChange) {
      var b = Store.book(id);
      if (!b) return UI.toast('Book not found.', 'danger');
      var loans = Store.activeForBook(b.id);
      var times = Store.state.issues.filter(function (i) { return i.bookId === b.id; }).length;
      var m = UI.modal({
        title: b.name, icon: 'book', size: 'lg',
        body: '<div class="modal-detail">' + UI.cover(b, 'lg') + '<div>' +
          UI.dl([
            ['Book ID', b.id], ['Author', b.author], ['Publisher', b.publisher], ['ISBN', b.isbn], ['Category', b.category],
            ['Shelf Location', b.shelf], ['Copies', b.qty + ' total · ' + Store.available(b) + ' available'],
            ['Status', UI.bookStatusBadge(Store.bookStatus(b)), true], ['Times borrowed', String(times)]
          ]) +
          (b.desc ? '<p style="margin-top:14px;color:var(--text-2)">' + esc(b.desc) + '</p>' : '') + '</div></div>' +
          '<h3 class="modal-section-title">Currently on loan</h3>' +
          (loans.length ? '<div class="panel"><table class="table table-light"><thead><tr><th>Issue ID</th><th>Member</th><th>Due Date</th><th>Status</th></tr></thead><tbody>' +
            loans.map(function (i) {
              var mem = Store.member(i.empNo);
              return '<tr><td>' + esc(i.id) + '</td><td>' + esc(mem ? mem.name : i.empNo) + '</td><td>' + UI.date(i.dueDate) + '</td><td>' + (Store.isOverdue(i) ? UI.badge('danger', 'Overdue') : UI.badge('info', 'Active')) + '</td></tr>';
            }).join('') + '</tbody></table></div>' : '<p class="field-hint">No copies are on loan.</p>'),
        footer: '<button class="btn btn-outline" data-close>Close</button>' +
          '<a class="btn btn-orange" href="#/books/edit/' + encodeURIComponent(b.id) + '" data-close>' + icon('editForm') + 'Edit</a>' +
          '<a class="btn btn-navy" href="#/issue?book=' + encodeURIComponent(b.id) + '" data-close>' + icon('repeat') + 'Issue this book</a>'
      });
      return m;
    }
  };

  function importBooks(rows) {
    if (rows.length < 2) throw new Error('The file has no data rows.');
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    var col = function (names) { for (var i = 0; i < names.length; i++) { var k = head.indexOf(names[i]); if (k >= 0) return k; } return -1; };
    var c = {
      id: col(['book id', 'id']), name: col(['book name', 'name', 'title']), author: col(['author']), publisher: col(['publisher']),
      isbn: col(['isbn']), category: col(['category']), shelf: col(['shelf', 'shelf number', 'shelf location']),
      qty: col(['quantity', 'qty', 'copies']), desc: col(['description', 'book description'])
    };
    if (c.name < 0) throw new Error('Could not find a "Book Name" column in the first row.');
    var get = function (r, k) { return k >= 0 ? String(r[k] || '').trim() : ''; };
    var res = { added: 0, updated: 0, skipped: 0 };
    rows.slice(1).forEach(function (r) {
      var name = get(r, c.name);
      var qty = parseInt(get(r, c.qty), 10);
      if (!name) { res.skipped++; return; }
      var data = {
        name: name, author: get(r, c.author) || 'Unknown', publisher: get(r, c.publisher), isbn: get(r, c.isbn),
        category: get(r, c.category) || 'Reference', shelf: get(r, c.shelf), qty: qty > 0 ? qty : 1, desc: get(r, c.desc)
      };
      var id = get(r, c.id), existing = id ? Store.book(id) : null;
      try {
        if (existing) { Store.updateBook(existing.id, data); res.updated++; }
        else { data.id = id || Store.nextBookId(); data.cover = null; Store.addBook(data); res.added++; }
      } catch (e) { res.skipped++; }
    });
    return res;
  }

  /* ================= Add / edit book ================= */
  Pages.bookForm = {
    nav: 'books',
    title: function (ctx) { return ctx.params.id ? 'Edit Book' : 'Add New Book'; },
    render: function (ctx) {
      var editing = !!ctx.params.id;
      var b = editing ? Store.book(ctx.params.id) : null;
      if (editing && !b) return UI.pageHead('book', 'Edit Book') + '<section class="panel">' + UI.empty('book', 'That book could not be found.') + '</section>';
      b = b || { id: Store.nextBookId(), name: '', author: '', publisher: '', isbn: '', category: '', shelf: '', qty: '', desc: '' };
      function inp(name, label, ic, val, ph, extra) {
        return '<div class="field"><label for="f-' + name + '">' + esc(label) + ' <span class="req">*</span></label><div class="input-icon">' + icon(ic) +
          '<input id="f-' + name + '" name="' + name + '" value="' + esc(val) + '" placeholder="' + esc(ph) + '" ' + (extra || '') + '></div></div>';
      }
      return '<section class="panel">' + UI.panelHead('book', editing ? 'Edit Book — ' + b.name : 'Add New Book') +
        '<form id="bookform" novalidate><div class="panel-body form-grid">' +
        inp('id', 'Book ID', 'book', b.id, 'Enter Book ID', editing ? 'readonly' : 'autocomplete="off"') +
        inp('name', 'Book Name', 'book', b.name, 'Enter Book Name', editing ? '' : 'autofocus') +
        inp('author', 'Author', 'user', b.author, 'Enter Author Name') +
        inp('publisher', 'Publisher', 'building', b.publisher, 'Enter Publisher Name') +
        inp('isbn', 'ISBN', 'barcode', b.isbn, 'Enter ISBN Number', 'inputmode="numeric"') +
        '<div class="field"><label for="f-category">Category <span class="req">*</span></label><div class="input-icon select-wrap">' + icon('grid') +
        '<select id="f-category" name="category"><option value="">Select Category</option>' + catOptions(b.category) + '</select></div></div>' +
        inp('shelf', 'Shelf Number', 'shelf', b.shelf, 'Enter Shelf Number') +
        inp('qty', 'Quantity', 'package', b.qty, 'Enter Quantity', 'type="number" min="1" step="1" inputmode="numeric"') +
        '<div class="field span-2"><label for="f-desc">Book Description <span class="opt">(optional)</span></label><div class="input-icon textarea">' + icon('fileText') +
        '<textarea id="f-desc" name="desc" rows="2" placeholder="Enter book description...">' + esc(b.desc) + '</textarea></div></div>' +
        '<div class="field span-2"><span class="field-label">Book Cover Upload <span class="opt">(optional — a cover is generated if none is uploaded)</span></span>' +
        '<div class="upload-row"><div class="dropzone" id="cover-zone" tabindex="0" role="button" aria-label="Upload book cover">' + icon('cloudUpload') +
        '<strong>Drag &amp; Drop Book Cover Here</strong><small>or</small><button type="button" class="btn btn-blue btn-sm" data-browse>Browse Files</button><small>JPG or PNG · max 2 MB</small></div>' +
        '<input type="file" id="cover-file" accept="image/png,image/jpeg,image/webp" hidden>' +
        '<div class="preview-box" id="cover-preview"></div></div></div>' +
        '</div><div class="panel-foot">' +
        '<button type="submit" class="btn btn-blue btn-lg">' + icon('save') + 'Save</button>' +
        '<button type="button" class="btn btn-gray btn-lg" id="breset">' + icon('refresh') + 'Reset</button>' +
        '<a class="btn btn-red btn-lg" href="#/books">' + icon('x') + 'Cancel</a>' +
        '</div></form></section>';
    },
    mount: function (root, ctx) {
      var form = root.querySelector('#bookform');
      if (!form) return;
      var editing = !!ctx.params.id;
      var orig = editing ? Store.book(ctx.params.id) : null;
      var cover = orig ? orig.cover : null;
      var preview = root.querySelector('#cover-preview');

      function drawPreview() {
        var data = { name: form.elements.name.value || 'Book Title', author: form.elements.author.value, category: form.elements.category.value, cover: cover };
        preview.innerHTML = cover || form.elements.name.value
          ? UI.cover(data, 'md') + (cover ? '<button type="button" class="icon-btn remove" id="cover-remove" aria-label="Remove cover">' + icon('x') + '</button>' : '<small>Generated cover</small>')
          : icon('layers') + '<span>No Preview</span>';
      }
      UI.dropzone(root.querySelector('#cover-zone'), root.querySelector('#cover-file'), function (url) { cover = url; drawPreview(); }, 360, 500);
      preview.addEventListener('click', function (e) { if (e.target.closest('#cover-remove')) { cover = null; drawPreview(); } });
      ['name', 'author', 'category'].forEach(function (n) { form.elements[n].addEventListener('input', drawPreview); form.elements[n].addEventListener('change', drawPreview); });
      drawPreview();

      root.querySelector('#breset').addEventListener('click', function () {
        form.reset();
        cover = orig ? orig.cover : null;
        UI.showErrors(form, {});
        drawPreview();
      });

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = {};
        ['id', 'name', 'author', 'publisher', 'isbn', 'category', 'shelf', 'qty', 'desc'].forEach(function (k) { v[k] = form.elements[k].value.trim(); });
        var errs = {};
        if (!v.id) errs.id = 'Book ID is required.';
        else if (!editing && Store.book(v.id)) errs.id = 'This Book ID is already in use.';
        if (!v.name) errs.name = 'Book name is required.';
        if (!v.author) errs.author = 'Author is required.';
        if (!v.publisher) errs.publisher = 'Publisher is required.';
        var digits = v.isbn.replace(/[\s-]/g, '');
        if (!v.isbn) errs.isbn = 'ISBN is required.';
        else if (!/^(\d{9}[\dXx]|\d{13})$/.test(digits)) errs.isbn = 'Enter a valid 10- or 13-digit ISBN.';
        if (!v.category) errs.category = 'Choose a category.';
        if (!v.shelf) errs.shelf = 'Shelf number is required.';
        var qty = Number(v.qty);
        if (!v.qty) errs.qty = 'Quantity is required.';
        else if (!Number.isInteger(qty) || qty < 1) errs.qty = 'Enter a whole number of 1 or more.';
        else if (editing && qty < Store.activeForBook(orig.id).length) errs.qty = Store.activeForBook(orig.id).length + ' copies are on loan — quantity cannot be lower.';
        if (!UI.showErrors(form, errs)) return;

        var data = { name: v.name, author: v.author, publisher: v.publisher, isbn: v.isbn, category: v.category, shelf: v.shelf.toUpperCase(), qty: qty, desc: v.desc, cover: cover };
        try {
          if (editing) { Store.updateBook(orig.id, data); UI.toast('Book updated.'); }
          else { data.id = v.id.toUpperCase(); Store.addBook(data); UI.toast('"' + data.name + '" added to the catalogue.'); }
          location.hash = '#/books';
        } catch (err) { UI.toast(err.message, 'danger'); }
      });
    }
  };
})();
